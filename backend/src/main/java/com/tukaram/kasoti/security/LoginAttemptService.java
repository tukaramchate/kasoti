package com.tukaram.kasoti.security;

import com.tukaram.kasoti.model.LoginAttempt;
import com.tukaram.kasoti.repository.LoginAttemptRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Locale;

/**
 * Tracks failed logins and locks out after {@value #MAX_ATTEMPTS} failures for
 * {@value #LOCK_TIME_MINUTES} minutes.
 *
 * <p>Counters are per (username, client IP), so someone guessing a password from one
 * address locks out only that address, not the real user. Brute force from many
 * addresses is limited by {@link RateLimitFilter}.
 *
 * <p>State lives in the database so it survives restarts and is shared by all replicas.
 * Every method runs in its own transaction: the caller's login transaction is read-only
 * and is rolled back when the login fails, which would otherwise discard the counter.
 */
@Slf4j
@Component
@RequiredArgsConstructor
@Transactional(propagation = Propagation.REQUIRES_NEW)
public class LoginAttemptService {

    static final int MAX_ATTEMPTS = 5;
    static final long LOCK_TIME_MINUTES = 15;
    private static final Duration LOCK_TIME = Duration.ofMinutes(LOCK_TIME_MINUTES);

    private final LoginAttemptRepository loginAttemptRepository;

    /** Record a failed login. */
    public void loginFailed(String username, String clientIp) {
        String key = key(username, clientIp);
        LocalDateTime now = LocalDateTime.now();
        LoginAttempt attempt = loginAttemptRepository.findById(key)
                .filter(a -> !isExpired(a, now))
                .orElseGet(() -> LoginAttempt.builder()
                        .attemptKey(key)
                        .username(normalize(username))
                        .failedAttempts(0)
                        .build());
        attempt.setFailedAttempts(attempt.getFailedAttempts() + 1);
        attempt.setLastFailedAt(now);
        loginAttemptRepository.save(attempt);
    }

    /** Record a successful login: resets the counter. */
    public void loginSucceeded(String username, String clientIp) {
        loginAttemptRepository.deleteById(key(username, clientIp));
    }

    /** Clear every lockout for a username, from any IP (after a password reset). */
    public void clearForUsername(String username) {
        loginAttemptRepository.deleteAllByUsername(normalize(username));
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW, readOnly = true)
    public boolean isLocked(String username, String clientIp) {
        return loginAttemptRepository.findById(key(username, clientIp))
                .filter(a -> !isExpired(a, LocalDateTime.now()))
                .map(a -> a.getFailedAttempts() >= MAX_ATTEMPTS)
                .orElse(false);
    }

    /** Minutes until the lock ends, rounded up (at least 1 while locked). */
    @Transactional(propagation = Propagation.REQUIRES_NEW, readOnly = true)
    public long getRemainingLockTimeMinutes(String username, String clientIp) {
        return loginAttemptRepository.findById(key(username, clientIp))
                .filter(a -> a.getFailedAttempts() >= MAX_ATTEMPTS)
                .map(a -> Duration.between(LocalDateTime.now(), a.getLastFailedAt().plus(LOCK_TIME)))
                .filter(d -> !d.isNegative() && !d.isZero())
                .map(d -> Math.max(1, (d.toSeconds() + 59) / 60))
                .orElse(0L);
    }

    /** Remove counters that can no longer cause a lock (hourly). */
    @Scheduled(fixedRate = 3_600_000)
    public void cleanUp() {
        int removed = loginAttemptRepository.deleteOlderThan(LocalDateTime.now().minus(LOCK_TIME));
        if (removed > 0) {
            log.debug("Removed {} stale login attempt records", removed);
        }
    }

    private boolean isExpired(LoginAttempt attempt, LocalDateTime now) {
        return attempt.getLastFailedAt().plus(LOCK_TIME).isBefore(now);
    }

    private String key(String username, String clientIp) {
        String user = username == null ? "" : username.toLowerCase(Locale.ROOT);
        return Hashing.sha256Hex(user + "|" + (clientIp == null ? "" : clientIp));
    }

    /** Lower-cased and cut to the column size; only used to find a user's rows. */
    private static String normalize(String username) {
        String user = username == null ? "" : username.toLowerCase(Locale.ROOT);
        return user.length() > 100 ? user.substring(0, 100) : user;
    }
}
