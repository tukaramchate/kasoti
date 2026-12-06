package com.tukaram.kasoti.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * API tests through the full Spring Security filter chain,
 * backed by an in-memory H2 database.
 *
 * Each request uses a unique client IP so the auth rate limiter
 * (30 requests/minute/IP) never interferes with the test run.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthAndSecurityIntegrationTest {

    private static final String PASSWORD = "Str0ng@Pass";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper json;

    private static String uniqueName() {
        return "u" + UUID.randomUUID().toString().replace("-", "").substring(0, 10);
    }

    private static MockHttpServletRequestBuilder withIp(MockHttpServletRequestBuilder req) {
        String ip = "10.0." + (int) (Math.random() * 250) + "." + (int) (Math.random() * 250);
        return req.with(r -> {
            r.setRemoteAddr(ip);
            return r;
        });
    }

    private MvcResult register(String username, String role) throws Exception {
        Map<String, Object> body = new HashMap<>(Map.of(
                "name", "Test User",
                "username", username,
                "email", username + "@example.com",
                "password", PASSWORD));
        if (role != null) body.put("role", role);
        return mvc.perform(withIp(post("/api/auth/register"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(body)))
                .andReturn();
    }

    private String login(String username, String password) throws Exception {
        MvcResult res = mvc.perform(withIp(post("/api/auth/login"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("username", username, "password", password))))
                .andExpect(status().isOk())
                .andReturn();
        return json.readTree(res.getResponse().getContentAsString()).get("token").asText();
    }

    private String newStudentToken() throws Exception {
        String username = uniqueName();
        assertThat(register(username, null).getResponse().getStatus()).isEqualTo(201);
        return login(username, PASSWORD);
    }

    // ---------- public endpoints ----------

    @Test
    void healthIsPublic() throws Exception {
        mvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));
    }

    @Test
    void quizListIsPublic() throws Exception {
        mvc.perform(get("/api/quizzes")).andExpect(status().isOk());
    }

    // ---------- registration ----------

    @Test
    void studentCanRegisterAndLogin() throws Exception {
        String username = uniqueName();
        MvcResult reg = register(username, null);
        assertThat(reg.getResponse().getStatus()).isEqualTo(201);

        JsonNode body = json.readTree(reg.getResponse().getContentAsString());
        assertThat(body.at("/user/username").asText()).isEqualTo(username);
        assertThat(body.at("/user/role").asText()).isEqualTo("STUDENT");
        assertThat(body.toString()).doesNotContain(PASSWORD);

        assertThat(login(username, PASSWORD)).isNotBlank();
    }

    @Test
    void cannotSelfRegisterAsAdmin() throws Exception {
        // A role in the request is ignored: self-registration always creates a student
        MvcResult reg = register(uniqueName(), "ADMIN");
        assertThat(reg.getResponse().getStatus()).isEqualTo(201);
        assertThat(json.readTree(reg.getResponse().getContentAsString()).at("/user/role").asText())
                .isEqualTo("STUDENT");
    }

    @Test
    void cannotSelfRegisterAsTeacher() throws Exception {
        MvcResult reg = register(uniqueName(), "TEACHER");
        assertThat(reg.getResponse().getStatus()).isEqualTo(201);
        assertThat(json.readTree(reg.getResponse().getContentAsString()).at("/user/role").asText())
                .isEqualTo("STUDENT");
    }

    @Test
    void weakPasswordIsRejected() throws Exception {
        mvc.perform(withIp(post("/api/auth/register"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of(
                                "username", uniqueName(),
                                "email", "weak@example.com",
                                "password", "password"))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void invalidEmailIsRejected() throws Exception {
        mvc.perform(withIp(post("/api/auth/register"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of(
                                "username", uniqueName(),
                                "email", "not-an-email",
                                "password", PASSWORD))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void duplicateUsernameIsRejected() throws Exception {
        String username = uniqueName();
        assertThat(register(username, null).getResponse().getStatus()).isEqualTo(201);

        int status = mvc.perform(withIp(post("/api/auth/register"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of(
                                "username", username,
                                "email", uniqueName() + "@example.com",
                                "password", PASSWORD))))
                .andReturn().getResponse().getStatus();
        assertThat(status).isIn(400, 409);
    }

    // ---------- login ----------

    @Test
    void wrongPasswordIsUnauthorized() throws Exception {
        String username = uniqueName();
        register(username, null);
        mvc.perform(withIp(post("/api/auth/login"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("username", username, "password", "Wr0ng@Pass"))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void unknownUserIsUnauthorized() throws Exception {
        mvc.perform(withIp(post("/api/auth/login"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("username", uniqueName(), "password", PASSWORD))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void seededAdminCanLogin() throws Exception {
        // DataInitializer seeds "admin" with ADMIN_PASSWORD (default Admin@123)
        // You can override the default password by setting the ADMIN_PASSWORD environment variable
        String password = System.getenv().getOrDefault("ADMIN_PASSWORD", "Admin@123");
        assertThat(login("admin", password)).isNotBlank();
    }

    // ---------- authorization ----------

    @Test
    void profileRequiresToken() throws Exception {
        mvc.perform(get("/api/profile")).andExpect(status().isUnauthorized());
    }

    @Test
    void invalidTokenIsRejected() throws Exception {
        mvc.perform(get("/api/profile").header("Authorization", "Bearer not.a.token"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void studentCanReadOwnProfile() throws Exception {
        String token = newStudentToken();
        mvc.perform(get("/api/profile").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
    }

    @Test
    void studentCannotAccessAdminEndpoints() throws Exception {
        String token = newStudentToken();
        mvc.perform(get("/api/admin/users").header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());
    }

    @Test
    void studentCannotCreateQuiz() throws Exception {
        String token = newStudentToken();
        mvc.perform(post("/api/quizzes")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminCanListUsers() throws Exception {
        String password = System.getenv().getOrDefault("ADMIN_PASSWORD", "Admin@123");
        String token = login("admin", password);
        mvc.perform(get("/api/admin/users").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
    }
}
