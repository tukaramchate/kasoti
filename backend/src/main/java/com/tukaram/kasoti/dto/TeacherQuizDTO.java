package com.tukaram.kasoti.dto;

import com.tukaram.kasoti.model.QuizStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Full quiz as seen by its owner (or an admin), including status and the answer key.
 * Returned by the teacher endpoints (my quizzes, create, update, close, status, edit).
 * Never return this to students; they get {@link QuizDTO}.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TeacherQuizDTO {
    private Long id;
    private String title;
    private String description;
    private String username;
    private String category;
    private String difficulty;
    private String tags;
    private QuizStatus status;
    private String shareCode;
    private Integer timeLimitMinutes;
    private Integer passPercentage;
    private Boolean negativeMarking;
    private Boolean shuffleQuestions;
    private Boolean shuffleOptions;
    private Boolean fullScreenRequired;
    private LocalDateTime startTime;
    private LocalDateTime endTime;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private Integer totalMarks;
    private Integer questionCount;
    private List<TeacherQuestionDTO> questions;
}
