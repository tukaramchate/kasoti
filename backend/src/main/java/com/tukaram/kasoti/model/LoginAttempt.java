package com.tukaram.kasoti.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Failed login counter for one (username, client IP) pair. Kept in the database
 * so lockouts survive restarts and are shared by all backend replicas.
 * The key is a SHA-256 hash, so it has a fixed length whatever the input; the
 * lower-cased username is kept too so all of a user's lockouts can be cleared.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(name = "login_attempt", indexes = @Index(name = "idx_login_attempt_username", columnList = "username"))
public class LoginAttempt {

    @Id
    @Column(name = "attempt_key", length = 64)
    private String attemptKey;

    @Column(name = "username", nullable = false, length = 100)
    private String username;

    @Column(name = "failed_attempts", nullable = false)
    private int failedAttempts;

    @Column(name = "last_failed_at", nullable = false)
    private LocalDateTime lastFailedAt;
}
