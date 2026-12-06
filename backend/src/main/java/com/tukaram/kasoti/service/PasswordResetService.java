package com.tukaram.kasoti.service;

import com.tukaram.kasoti.model.PasswordResetToken;
import com.tukaram.kasoti.repository.PasswordResetTokenRepository;
import com.tukaram.kasoti.security.Hashing;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.Optional;

/**
 * Password reset tokens, stored in the database (hash only) so they survive restarts
 * and work on every backend replica. A user has at most one live token: asking again
 * replaces the previous one.
 */
@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class PasswordResetService {

    public static final int TOKEN_EXPIRY_MINUTES = 30;
    private static final int TOKEN_BYTES = 32;
    private static final SecureRandom secureRandom = new SecureRandom();

    private final PasswordResetTokenRepository tokenRepository;

    /**
     * Create a reset token for the user and return the raw token (to be emailed).
     * Any earlier token for the same user stops working.
     */
    public String generateResetToken(Long userId) {
        byte[] tokenBytes = new byte[TOKEN_BYTES];
        secureRandom.nextBytes(tokenBytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(tokenBytes);

        tokenRepository.deleteAllByUserId(userId);
        tokenRepository.save(PasswordResetToken.builder()
                .tokenHash(Hashing.sha256Hex(token))
                .userId(userId)
                .expiresAt(LocalDateTime.now().plusMinutes(TOKEN_EXPIRY_MINUTES))
                .build());
        return token;
    }

    /**
     * Return the user ID the token belongs to, if the token exists and hasn't expired.
     */
    @Transactional(readOnly = true)
    public Optional<Long> validateToken(String token) {
        if (token == null || token.isBlank()) {
            return Optional.empty();
        }
        return tokenRepository.findByTokenHash(Hashing.sha256Hex(token))
                .filter(t -> LocalDateTime.now().isBefore(t.getExpiresAt()))
                .map(PasswordResetToken::getUserId);
    }

    /** Remove every reset token of the user (after a successful reset or password change). */
    public void invalidateAllForUser(Long userId) {
        tokenRepository.deleteAllByUserId(userId);
    }

    /** Delete expired tokens every 10 minutes. */
    @Scheduled(fixedRate = 600_000)
    public void cleanExpiredTokens() {
        int removed = tokenRepository.deleteExpired(LocalDateTime.now());
        if (removed > 0) {
            log.debug("Cleaned {} expired reset tokens", removed);
        }
    }
}
