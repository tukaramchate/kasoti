package com.tukaram.kasoti.service;

import com.tukaram.kasoti.dto.ProctoringResultResponse;
import com.tukaram.kasoti.dto.ViolationLogDTO;
import com.tukaram.kasoti.exception.BadRequestException;
import com.tukaram.kasoti.exception.ResourceNotFoundException;
import com.tukaram.kasoti.model.*;
import com.tukaram.kasoti.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.util.Base64;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;


/**
 * Orchestrates proctoring sessions: reference face storage, AI frame analysis,
 * warning counting, violation logging, and session termination.
 */
@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ProctoringService {

    private final ProctorSessionRepository sessionRepo;
    private final ProctorViolationRepository violationRepo;
    private final UserRepository userRepo;
    private final QuizRepository quizRepo;
    private final FileStorageService fileStorageService;

    /** Warning limit — override via PROCTOR_WARNING_LIMIT env var or application.properties */
    @Value("${proctor.warning.limit:3}")
    private int defaultWarningLimit;

    /** URL of the Python AI microservice */
    @Value("${proctor.ai.url:http://localhost:5000}")
    private String aiServiceUrl;

    private final RestTemplate restTemplate;

    // ── Session Lifecycle ──────────────────────────────────────────────────────

    /**
     * Start a new proctoring session for a student/quiz combination.
     * Saves the reference face image to the local file system (not PostgreSQL BYTEA).
     * Idempotent: if a session already exists, returns the existing one.
     */
    @Transactional
    public ProctorSession startSession(Long userId, Long quizId, String referenceImageBase64) {
        // Return existing session if already started (e.g. page refresh)
        return sessionRepo.findByUserIdAndQuizId(userId, quizId).orElseGet(() -> {
            User user = userRepo.findById(userId)
                    .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));
            Quiz quiz = quizRepo.findById(quizId)
                    .orElseThrow(() -> new ResourceNotFoundException("Quiz", "id", quizId));

            // Save reference image to disk — store only the filename in the DB row
            String refImagePath = fileStorageService.saveBase64Image(referenceImageBase64);
            if (refImagePath == null) {
                log.warn("Could not save reference image for userId={} quizId={} — face-match check will be skipped",
                        userId, quizId);
            }

            ProctorSession session = ProctorSession.builder()
                    .user(user)
                    .quiz(quiz)
                    .referenceImagePath(refImagePath)
                    .warningLimit(defaultWarningLimit)
                    .build();

            log.info("Proctoring session started: userId={} quizId={}", userId, quizId);
            return sessionRepo.save(session);
        });
    }

    /**
     * Analyze a webcam frame. Calls the Python AI service (or logs client-side
     * violations directly). Increments warnings and returns the result.
     *
     * FAIL-SAFE: If the AI service is unreachable or crashes, we emit a SYSTEM_ERROR
     * violation instead of silently treating it as OK. Teachers can observe these in
     * the violation log. The exam is NOT auto-terminated on SYSTEM_ERROR alone.
     */
    @Transactional
    public ProctoringResultResponse analyzeFrame(Long userId, Long quizId,
                                                  String imageBase64,
                                                  String clientViolationType) {
        ProctorSession session = sessionRepo.findByUserIdAndQuizId(userId, quizId)
                .orElseThrow(() -> new BadRequestException("No active proctoring session for this quiz"));

        // Already terminated — do not process further
        if (session.getStatus() == ProctoringStatus.TERMINATED) {
            return buildResponse("EXAM_TERMINATED", session, true);
        }

        String detectedViolation;
        String frameImagePath = null;

        // ── Client-side violations (TAB_SWITCH, FULLSCREEN_EXIT) ─────────────
        if (clientViolationType != null && !clientViolationType.isBlank()) {
            detectedViolation = clientViolationType;
        } else {
            // ── Call Python AI service ────────────────────────────────────────
            // Read reference image bytes from disk to send to Python AI
            byte[] referenceBytes = fileStorageService.readImage(session.getReferenceImagePath());
            detectedViolation = callAiService(imageBase64, referenceBytes);

            if (!"OK".equals(detectedViolation)) {
                // Save the offending frame to disk as evidence
                frameImagePath = fileStorageService.saveBase64Image(imageBase64);
            }
        }

        // ── OK — no violation ─────────────────────────────────────────────────
        if ("OK".equals(detectedViolation)) {
            return buildResponse("OK", session, false);
        }

        // ── Log violation ─────────────────────────────────────────────────────
        ViolationType violationType = parseViolationType(detectedViolation);
        String severity = isSevere(violationType) ? "HIGH" : "LOW";

        ProctorViolation violation = ProctorViolation.builder()
                .session(session)
                .violationType(violationType)
                .severity(severity)
                .frameImagePath(frameImagePath)
                .build();
        violationRepo.save(violation);

        // ── SYSTEM_ERROR does not count as a student warning ──────────────────
        // We log it as HIGH severity for teacher review but do not penalize student.
        if (violationType == ViolationType.SYSTEM_ERROR) {
            log.error("AI service SYSTEM_ERROR: userId={} quizId={} — exam continues, teacher notified via violation log",
                    userId, quizId);
            sessionRepo.save(session);
            return buildResponse(detectedViolation, session, false);
        }

        // ── Increment warning count ───────────────────────────────────────────
        session.setWarningCount(session.getWarningCount() + 1);
        log.warn("Proctoring violation: userId={} quizId={} type={} warnings={}/{}",
                userId, quizId, violationType, session.getWarningCount(), session.getWarningLimit());

        // ── Check termination threshold ───────────────────────────────────────
        boolean terminated = session.getWarningCount() >= session.getWarningLimit();
        if (terminated) {
            session.setStatus(ProctoringStatus.TERMINATED);
            log.warn("Exam TERMINATED: userId={} quizId={}", userId, quizId);
        }
        sessionRepo.save(session);

        return buildResponse(terminated ? "EXAM_TERMINATED" : detectedViolation, session, terminated);
    }

    /**
     * Mark a session as COMPLETED (called when student submits exam normally).
     */
    @Transactional
    public void endSession(Long userId, Long quizId) {
        sessionRepo.findByUserIdAndQuizId(userId, quizId).ifPresent(session -> {
            if (session.getStatus() == ProctoringStatus.ACTIVE) {
                session.setStatus(ProctoringStatus.COMPLETED);
                sessionRepo.save(session);
                log.info("Proctoring session COMPLETED: userId={} quizId={}", userId, quizId);
            }
        });
    }

    // ── Query Methods ──────────────────────────────────────────────────────────

    /** Get current session status (for frontend polling). */
    public ProctorSession getSession(Long userId, Long quizId) {
        return sessionRepo.findByUserIdAndQuizId(userId, quizId)
                .orElseThrow(() -> new ResourceNotFoundException("ProctorSession", "user+quiz", userId + "/" + quizId));
    }

    /** Get all violations for a session (teacher/admin review). */
    public List<ViolationLogDTO> getViolations(Long sessionId) {
        ProctorSession session = sessionRepo.findById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("ProctorSession", "id", sessionId));

        return violationRepo.findBySessionIdOrderByOccurredAtAsc(sessionId).stream()
                .map(v -> ViolationLogDTO.builder()
                        .id(v.getId())
                        .sessionId(sessionId)
                        .userId(session.getUser().getId())
                        .username(session.getUser().getUsername())
                        .quizId(session.getQuiz().getId())
                        .quizTitle(session.getQuiz().getTitle())
                        .violationType(v.getViolationType())
                        .severity(v.getSeverity())
                        .occurredAt(v.getOccurredAt())
                        .hasFrameImage(v.getFrameImagePath() != null)
                        .build())
                .collect(Collectors.toList());
    }

    // ── Internal Helpers ──────────────────────────────────────────────────────

    /**
     * Call the Python AI service and return the violation type string.
     *
     * SECURITY FIX: Previously fell back to "OK" silently on any exception,
     * allowing students to bypass proctoring if the AI service went down.
     * Now returns "SYSTEM_ERROR" which is logged as a HIGH-severity violation
     * visible to teachers, while NOT penalising the student's warning count.
     */
    @SuppressWarnings("unchecked")
    private String callAiService(String imageBase64, byte[] referenceImageBytes) {
        try {
            Map<String, Object> body = new HashMap<>();
            body.put("image", imageBase64);

            // Re-encode reference image bytes back to Base64 for the AI service
            if (referenceImageBytes != null) {
                body.put("referenceImage", Base64.getEncoder().encodeToString(referenceImageBytes));
            }

            ResponseEntity<Map> response = restTemplate.postForEntity(
                    aiServiceUrl + "/detect", body, Map.class);

            if (response.getBody() != null) {
                return String.valueOf(response.getBody().getOrDefault("result", "OK"));
            }
            // Null body is unexpected — treat as system error
            log.error("AI service returned null response body");
            return "SYSTEM_ERROR";
        } catch (Exception e) {
            // Do NOT fall back to OK — surface the failure as SYSTEM_ERROR
            log.error("AI service unreachable or failed: {} — recording SYSTEM_ERROR violation", e.getMessage());
            return "SYSTEM_ERROR";
        }
    }

    private ViolationType parseViolationType(String raw) {
        try {
            return ViolationType.valueOf(raw.toUpperCase());
        } catch (IllegalArgumentException e) {
            return ViolationType.NO_FACE;
        }
    }

    private boolean isSevere(ViolationType type) {
        return type == ViolationType.PHONE_DETECTED
                || type == ViolationType.FACE_MISMATCH
                || type == ViolationType.MULTIPLE_PERSON
                || type == ViolationType.SYSTEM_ERROR; // AI failure is always HIGH severity
    }

    private ProctoringResultResponse buildResponse(String status, ProctorSession session, boolean terminated) {
        return ProctoringResultResponse.builder()
                .status(status)
                .message(buildMessage(status, session))
                .warningCount(session.getWarningCount())
                .warningLimit(session.getWarningLimit())
                .terminated(terminated)
                .build();
    }

    private String buildMessage(String status, ProctorSession session) {
        return switch (status) {
            case "NO_FACE"         -> "No face detected. Warning " + session.getWarningCount() + "/" + session.getWarningLimit();
            case "MULTIPLE_PERSON" -> "Multiple persons detected! Warning " + session.getWarningCount() + "/" + session.getWarningLimit();
            case "PHONE_DETECTED"  -> "Mobile phone detected! Warning " + session.getWarningCount() + "/" + session.getWarningLimit();
            case "FACE_MISMATCH"   -> "Face does not match. Warning " + session.getWarningCount() + "/" + session.getWarningLimit();
            case "TAB_SWITCH"      -> "Tab switching detected. Warning " + session.getWarningCount() + "/" + session.getWarningLimit();
            case "FULLSCREEN_EXIT" -> "Fullscreen exit detected. Warning " + session.getWarningCount() + "/" + session.getWarningLimit();
            case "EXAM_TERMINATED" -> "Exam terminated due to repeated violations.";
            case "SYSTEM_ERROR"    -> "Proctoring system error — your exam continues. An alert has been sent to the teacher.";
            default                -> "OK";
        };
    }
}
