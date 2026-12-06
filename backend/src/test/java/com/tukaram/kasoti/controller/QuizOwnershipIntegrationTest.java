package com.tukaram.kasoti.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Teacher quiz endpoints: DTO responses with the answer key, owner-only access,
 * draft visibility, leaderboard access, status lifecycle and export headers.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class QuizOwnershipIntegrationTest {

    private static final String PASSWORD = "Str0ng@Pass";
    private static final AtomicInteger IP_COUNTER = new AtomicInteger();

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper json;

    private String teacherToken;
    private String studentToken;

    private static String uniqueName() {
        return "q" + UUID.randomUUID().toString().replace("-", "").substring(0, 10);
    }

    private static MockHttpServletRequestBuilder withIp(MockHttpServletRequestBuilder req) {
        int n = IP_COUNTER.incrementAndGet();
        String ip = "10.8." + (n / 250) + "." + (n % 250);
        return req.with(r -> {
            r.setRemoteAddr(ip);
            return r;
        });
    }

    private JsonNode body(MvcResult result) throws Exception {
        return json.readTree(result.getResponse().getContentAsString());
    }

    private String login(String username, String password) throws Exception {
        MvcResult res = mvc.perform(withIp(post("/api/auth/login"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("username", username, "password", password))))
                .andExpect(status().isOk())
                .andReturn();
        return body(res).get("token").asText();
    }

    private long registerStudent(String username) throws Exception {
        MvcResult res = mvc.perform(withIp(post("/api/auth/register"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of(
                                "name", "Test",
                                "username", username,
                                "email", username + "@example.com",
                                "password", PASSWORD))))
                .andExpect(status().isCreated())
                .andReturn();
        return body(res).at("/user/id").asLong();
    }

    @BeforeEach
    void setUp() throws Exception {
        String adminToken = login("admin", System.getenv().getOrDefault("ADMIN_PASSWORD", "Admin@123"));

        String teacher = uniqueName();
        long teacherId = registerStudent(teacher);
        mvc.perform(put("/api/admin/users/" + teacherId + "/role")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"TEACHER\"}"))
                .andExpect(status().isOk());
        teacherToken = login(teacher, PASSWORD);

        String student = uniqueName();
        registerStudent(student);
        studentToken = login(student, PASSWORD);
    }

    private JsonNode createQuiz() throws Exception {
        Map<String, Object> quiz = Map.of(
                "title", "Ownership quiz",
                "category", "Test",
                "questions", List.of(Map.of(
                        "text", "2 + 2?",
                        "questionType", "MCQ",
                        "options", List.of("3", "4", "5", "6"),
                        "correctOption", "4",
                        "marks", 1)));
        MvcResult res = mvc.perform(post("/api/quizzes")
                        .header("Authorization", "Bearer " + teacherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(quiz)))
                .andExpect(status().isCreated())
                .andReturn();
        return body(res);
    }

    private MvcResult setStatus(long id, String status) throws Exception {
        return mvc.perform(put("/api/quizzes/" + id + "/status")
                        .param("status", status)
                        .header("Authorization", "Bearer " + teacherToken))
                .andReturn();
    }

    @Test
    void createReturnsTeacherDtoNotEntity() throws Exception {
        JsonNode quiz = createQuiz();
        assertThat(quiz.get("status").asText()).isEqualTo("DRAFT");
        assertThat(quiz.at("/questions/0/correctOption").asText()).isEqualTo("4");
        assertThat(quiz.has("createdBy")).isFalse(); // the User entity is no longer serialized
        assertThat(quiz.get("username")).isNotNull();
    }

    @Test
    void ownerCanLoadDraftForEditingButOthersCannot() throws Exception {
        long id = createQuiz().get("id").asLong();

        MvcResult edit = mvc.perform(get("/api/quizzes/" + id + "/edit")
                        .header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(body(edit).at("/questions/0/correctOption").asText()).isEqualTo("4");

        mvc.perform(get("/api/quizzes/" + id + "/edit").header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void draftIsHiddenFromPublicButVisibleToOwner() throws Exception {
        long id = createQuiz().get("id").asLong();

        mvc.perform(get("/api/quizzes/" + id)).andExpect(status().isNotFound());
        mvc.perform(get("/api/quizzes/" + id).header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isNotFound());

        MvcResult owner = mvc.perform(get("/api/quizzes/" + id).header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isOk())
                .andReturn();
        // Even for the owner this endpoint never includes answers
        assertThat(body(owner).toString()).doesNotContain("correctOption");
    }

    @Test
    void leaderboardOfDraftOrUnknownQuizIsNotFound() throws Exception {
        long id = createQuiz().get("id").asLong();
        mvc.perform(get("/api/quizzes/" + id + "/leaderboard")).andExpect(status().isNotFound());
        mvc.perform(get("/api/quizzes/999999/leaderboard")).andExpect(status().isNotFound());

        assertThat(setStatus(id, "PUBLISHED").getResponse().getStatus()).isEqualTo(200);
        mvc.perform(get("/api/quizzes/" + id + "/leaderboard")).andExpect(status().isOk());
    }

    @Test
    void statusChangesFollowTheLifecycle() throws Exception {
        long id = createQuiz().get("id").asLong();

        assertThat(setStatus(id, "CLOSED").getResponse().getStatus()).isEqualTo(400); // draft can't be closed
        assertThat(setStatus(id, "DRAFT").getResponse().getStatus()).isEqualTo(400);  // already draft

        MvcResult published = setStatus(id, "PUBLISHED");
        assertThat(published.getResponse().getStatus()).isEqualTo(200);
        assertThat(body(published).get("shareCode").asText()).isNotBlank();

        assertThat(setStatus(id, "CLOSED").getResponse().getStatus()).isEqualTo(200);
        assertThat(setStatus(id, "PUBLISHED").getResponse().getStatus()).isEqualTo(200); // re-open
        assertThat(setStatus(id, "DRAFT").getResponse().getStatus()).isEqualTo(200);     // no attempts yet
    }

    @Test
    void cannotMoveBackToDraftAfterAnAttempt() throws Exception {
        JsonNode quiz = createQuiz();
        long id = quiz.get("id").asLong();
        long questionId = quiz.at("/questions/0/id").asLong();
        setStatus(id, "PUBLISHED");

        mvc.perform(post("/api/quizzes/" + id + "/submit")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of(
                                "answers", Map.of(String.valueOf(questionId), "4"),
                                "timeTakenSeconds", 10))))
                .andExpect(status().isOk());

        assertThat(setStatus(id, "DRAFT").getResponse().getStatus()).isEqualTo(400);
    }

    @Test
    void exportsAreSentAsAttachments() throws Exception {
        long id = createQuiz().get("id").asLong();

        MvcResult jsonExport = mvc.perform(get("/api/quizzes/" + id + "/export")
                        .header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(jsonExport.getResponse().getHeader(HttpHeaders.CONTENT_DISPOSITION))
                .startsWith("attachment;").contains("quiz-" + id + ".json");

        MvcResult csvExport = mvc.perform(get("/api/quizzes/" + id + "/attempts/export")
                        .header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(csvExport.getResponse().getHeader(HttpHeaders.CONTENT_DISPOSITION))
                .startsWith("attachment;").contains("quiz-" + id + "-attempts.csv");
        assertThat(csvExport.getResponse().getContentType()).contains("text/csv").containsIgnoringCase("utf-8");
    }
}
