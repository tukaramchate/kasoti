package com.tukaram.kasoti.security;

import com.tukaram.kasoti.model.Role;
import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JwtTokenProviderTest {

    private static final String SECRET =
            "dGVzdFNlY3JldEtleUZvckthc290aUFwcFRlc3RpbmdPbmx5MTIzNDU2Nzg5MEFCQ0RFRkdISUpLTE1OT1BRUlNUVVZXWFla";
    private static final String OTHER_SECRET =
            "b3RoZXJTZWNyZXRLZXlGb3JLYXNvdGlBcHBUZXN0aW5nT25seTEyMzQ1Njc4OTBBQkNERUZHSElKS0xNTk9QUVJTVFVW";

    private JwtTokenProvider provider;

    private static JwtTokenProvider newProvider(String secret, long expirationMs) {
        JwtTokenProvider p = new JwtTokenProvider();
        ReflectionTestUtils.setField(p, "jwtSecret", secret);
        ReflectionTestUtils.setField(p, "jwtExpiration", expirationMs);
        return p;
    }

    @BeforeEach
    void setUp() {
        provider = newProvider(SECRET, 60_000);
        provider.validateSecret();
    }

    @Test
    void generatedTokenRoundTripsClaims() {
        String token = provider.generateToken("alice", 42L, Role.TEACHER);

        assertThat(provider.validateToken(token)).isTrue();
        Claims claims = provider.parseClaims(token);
        assertThat(provider.getUsernameFromClaims(claims)).isEqualTo("alice");
        assertThat(provider.getUserIdFromClaims(claims)).isEqualTo(42L);
        assertThat(provider.getRoleFromClaims(claims)).isEqualTo(Role.TEACHER);
    }

    @Test
    void tamperedTokenIsRejected() {
        String token = provider.generateToken("alice", 1L, Role.STUDENT);
        // Flip a character in the payload section
        String[] parts = token.split("\\.");
        char c = parts[1].charAt(5);
        parts[1] = parts[1].substring(0, 5) + (c == 'A' ? 'B' : 'A') + parts[1].substring(6);
        String tampered = String.join(".", parts);
        assertThat(provider.validateToken(tampered)).isFalse();
    }

    @Test
    void tokenSignedWithOtherKeyIsRejected() {
        JwtTokenProvider other = newProvider(OTHER_SECRET, 60_000);
        String foreign = other.generateToken("mallory", 1L, Role.ADMIN);
        assertThat(provider.validateToken(foreign)).isFalse();
    }

    @Test
    void expiredTokenIsRejected() {
        JwtTokenProvider shortLived = newProvider(SECRET, -60_000);
        String expired = shortLived.generateToken("alice", 1L, Role.STUDENT);
        assertThat(provider.validateToken(expired)).isFalse();
    }

    @Test
    void garbageTokenIsRejected() {
        assertThat(provider.validateToken("not-a-jwt")).isFalse();
        assertThat(provider.validateToken("")).isFalse();
    }

    @Test
    void missingSecretFailsFast() {
        JwtTokenProvider p = newProvider("", 60_000);
        assertThatThrownBy(p::validateSecret)
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("JWT_SECRET");
    }

    @Test
    void shortSecretFailsFast() {
        JwtTokenProvider p = newProvider("c2hvcnQ=", 60_000); // "short"
        assertThatThrownBy(p::validateSecret)
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("at least 256 bits");
    }
}
