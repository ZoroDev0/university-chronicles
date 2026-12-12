package com.cinemora;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.cinemora.profile.Profile;
import com.cinemora.profile.ProfileRepository;
import com.cinemora.user.Role;
import com.cinemora.user.User;
import com.cinemora.user.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

/** Boots the full application against H2 (MySQL mode) with the real Flyway migrations and seed data. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
public abstract class IntegrationTestSupport {

    protected static final String PASSWORD = "Passw0rd!";

    @Autowired protected MockMvc mvc;
    @Autowired protected ObjectMapper json;
    @Autowired protected UserRepository users;
    @Autowired protected ProfileRepository profiles;
    @Autowired protected PasswordEncoder encoder;

    protected String uniqueEmail(String prefix) {
        return prefix + "-" + UUID.randomUUID().toString().substring(0, 8) + "@test.cinemora";
    }

    /** Registers a USER through the public API and returns its bearer token. */
    protected String registerUser(String email) throws Exception {
        String body = json.writeValueAsString(Map.of("email", email, "password", PASSWORD, "displayName", "Tester"));
        String response = mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return json.readTree(response).get("token").asText();
    }

    protected String newUserToken() throws Exception {
        return registerUser(uniqueEmail("user"));
    }

    /** Creates an ADMIN directly (admins cannot self-register) and logs in through the API. */
    protected String newAdminToken() throws Exception {
        String email = uniqueEmail("admin");
        User admin = users.save(new User(email, encoder.encode(PASSWORD), Role.ADMIN));
        profiles.save(new Profile(admin, "Test Admin"));
        return login(email, PASSWORD);
    }

    protected String login(String email, String password) throws Exception {
        String body = json.writeValueAsString(Map.of("email", email, "password", password));
        String response = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return json.readTree(response).get("token").asText();
    }

    protected static String bearer(String token) {
        return "Bearer " + token;
    }

    protected JsonNode read(String content) throws Exception {
        return json.readTree(content);
    }
}
