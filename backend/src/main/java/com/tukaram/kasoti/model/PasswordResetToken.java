package com.tukaram.kasoti.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * A pending password reset. Only the SHA-256 hash of the token is stored, so a
 * database leak doesn't expose usable reset links. Kept in the database (not in
 * memory) so tokens survive restarts and work across backend replicas.
 * userId is a plain column, not a foreign key, so deleting a user isn't blocked.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(name = "password_reset_token", indexes = @Index(name = "idx_reset_token_user", columnList = "user_id"))
public class PasswordResetToken {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "token_hash", nullable = false, unique = true, length = 64)
    private String tokenHash;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt;
}
