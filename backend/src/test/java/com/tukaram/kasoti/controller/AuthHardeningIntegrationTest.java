package com.tukaram.kasoti.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tukaram.kasoti.service.EmailService;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Login lockout, username enumeration, registration uniqueness, password change
 * and the email password reset flow.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthHardeningIntegrationTest {

    private static final String PASSWORD = "Str0ng@Pass";
    private static final String NEW_PASSWORD = "N3w@Passw0rd";
    private static final AtomicInteger IP_COUNTER = new AtomicInteger();

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper json;

    @MockBean
    private EmailService emailService;

    private static String uniqueName() {
        return "h" + UUID.randomUUID().toString().replace("-", "").substring(0, 10);
    }

    /** A fresh client IP per call, so the rate limiter and lockouts don't interfere. */
    private static String newIp() {
        int n = IP_COUNTER.incrementAndGet();
        return "10.9." + (n / 250) + "." + (n % 250);
    }

    private static MockHttpServletRequestBuilder fromIp(MockHttpServletRequestBuilder req, String ip) {
        return req.with(r -> {
            r.setRemoteAddr(ip);
            return r;
        });
    }

    private MvcResult register(String username, String email) throws Exception {
        return mvc.perform(fromIp(post("/api/auth/register"), newIp())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of(
                                "name", "Test User",
                                "username", username,
                                "email", email,
                                "password", PASSWORD))))
                .andReturn();
    }

    private MvcResult login(String username, String password, String ip) throws Exception {
        return mvc.perform(fromIp(post("/api/auth/login"), ip)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("username", username, "password", password))))
                .andReturn();
    }

    private JsonNode body(MvcResult result) throws Exception {
        return json.readTree(result.getResponse().getContentAsString());
    }

    // ---------- enumeration ----------

    @Test
    void unknownUserAndWrongPasswordGiveTheSameError() throws Exception {
        String username = uniqueName();
        register(username, username + "@example.com");

        MvcResult wrongPassword = login(username, "Wr0ng@Pass", newIp());
        MvcResult unknownUser = login(uniqueName(), "Wr0ng@Pass", newIp());

        assertThat(wrongPassword.getResponse().getStatus()).isEqualTo(401);
        assertThat(unknownUser.getResponse().getStatus()).isEqualTo(401);
        assertThat(body(wrongPassword).get("message").asText())
                .isEqualTo(body(unknownUser).get("message").asText())
                .isEqualTo("Invalid username or password");
    }

    // ---------- lockout ----------

    @Test
    void lockoutAppliesOnlyToTheAttackingAddress() throws Exception {
        String username = uniqueName();
        register(username, username + "@example.com");
        String attackerIp = newIp();

        for (int i = 0; i < 4; i++) {
            assertThat(login(username, "Wr0ng@Pass", attackerIp).getResponse().getStatus()).isEqualTo(401);
        }
        assertThat(login(username, "Wr0ng@Pass", attackerIp).getResponse().getStatus()).isEqualTo(423);
        // Even the right password is refused from the locked address...
        assertThat(login(username, PASSWORD, attackerIp).getResponse().getStatus()).isEqualTo(423);
        // ...but the real user, from another address, can still sign in
        assertThat(login(username, PASSWORD, newIp()).getResponse().getStatus()).isEqualTo(200);
    }

    @Test
    void unknownUsernamesAreLockedOutLikeRealOnes() throws Exception {
        String ghost = uniqueName();
        String ip = newIp();
        for (int i = 0; i < 4; i++) {
            login(ghost, "Wr0ng@Pass", ip);
        }
        assertThat(login(ghost, "Wr0ng@Pass", ip).getResponse().getStatus()).isEqualTo(423);
    }

    // ---------- registration ----------

    @Test
    void usernameUniquenessIgnoresCase() throws Exception {
        String username = uniqueName();
        assertThat(register(username, username + "@example.com").getResponse().getStatus()).isEqualTo(201);
        assertThat(register(username.toUpperCase(), uniqueName() + "@example.com").getResponse().getStatus())
                .isEqualTo(400);
    }

    @Test
    void emailIsStoredLowerCaseAndUniqueIgnoringCase() throws Exception {
        String username = uniqueName();
        MvcResult first = register(username, username.toUpperCase() + "@Example.COM");
        assertThat(first.getResponse().getStatus()).isEqualTo(201);
        assertThat(body(first).at("/user/email").asText()).isEqualTo(username + "@example.com");

        assertThat(register(uniqueName(), username + "@example.com").getResponse().getStatus()).isEqualTo(400);
    }

    // ---------- password change ----------

    @Test
    void changingPasswordLogsOutOtherSessions() throws Exception {
        String username = uniqueName();
        register(username, username + "@example.com");
        String oldToken = body(login(username, PASSWORD, newIp())).get("token").asText();

        MvcResult change = mvc.perform(post("/api/profile/change-password")
                        .header("Authorization", "Bearer " + oldToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of(
                                "currentPassword", PASSWORD,
                                "newPassword", NEW_PASSWORD))))
                .andExpect(status().isOk())
                .andReturn();
        String newToken = body(change).get("token").asText();

        mvc.perform(get("/api/profile").header("Authorization", "Bearer " + oldToken))
                .andExpect(status().isUnauthorized());
        mvc.perform(get("/api/profile").header("Authorization", "Bearer " + newToken))
                .andExpect(status().isOk());
    }

    // ---------- password reset ----------

    @Test
    void forgotPasswordForUnknownEmailSendsNothing() throws Exception {
        mvc.perform(fromIp(post("/api/auth/forgot-password"), newIp())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("email", uniqueName() + "@example.com"))))
                .andExpect(status().isOk());
        verify(emailService, never()).sendPasswordResetEmail(anyString(), anyString(), anyInt());
    }

    @Test
    void passwordResetByEmailWorksOnceAndClearsLockout() throws Exception {
        String username = uniqueName();
        String email = username + "@example.com";
        register(username, email);

        // Lock the account from one address first
        String ip = newIp();
        for (int i = 0; i < 5; i++) {
            login(username, "Wr0ng@Pass", ip);
        }
        assertThat(login(username, PASSWORD, ip).getResponse().getStatus()).isEqualTo(423);

        // Email address is matched ignoring case
        mvc.perform(fromIp(post("/api/auth/forgot-password"), newIp())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("email", email.toUpperCase()))))
                .andExpect(status().isOk());

        ArgumentCaptor<String> token = ArgumentCaptor.forClass(String.class);
        verify(emailService).sendPasswordResetEmail(eq(email), token.capture(), anyInt());

        MvcResult reset = resetPassword(token.getValue());
        assertThat(reset.getResponse().getStatus()).isEqualTo(200);

        // Token is single use
        assertThat(resetPassword(token.getValue()).getResponse().getStatus()).isEqualTo(400);

        // Lockout cleared, new password works, old one doesn't
        assertThat(login(username, NEW_PASSWORD, ip).getResponse().getStatus()).isEqualTo(200);
        assertThat(login(username, PASSWORD, newIp()).getResponse().getStatus()).isEqualTo(401);
    }

    @Test
    void invalidResetTokenIsRejected() throws Exception {
        assertThat(resetPassword("not-a-real-token").getResponse().getStatus()).isEqualTo(400);
    }

    private MvcResult resetPassword(String token) throws Exception {
        return mvc.perform(fromIp(post("/api/auth/reset-password"), newIp())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("token", token, "newPassword", NEW_PASSWORD))))
                .andReturn();
    }
}
