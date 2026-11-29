package com.chopper.client;

import com.chopper.config.AiProperties;
import com.chopper.exception.Exceptions.MlServiceException;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

/** Wire format for Gemini generateContent and xAI chat completions (JSON mode). */
class LlmClientTest {

    private static AiProperties props(String provider) {
        return new AiProperties(provider,
                new AiProperties.Provider("g-key", "gemini-test", "https://gemini.example/v1beta"),
                new AiProperties.Provider("x-key", "grok-test", "https://grok.example/v1"), Duration.ofSeconds(5), 10);
    }

    @Test
    void geminiRequestAndResponse() {
        RestClient.Builder b = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(b).build();
        LlmClient c = new LlmClient(props("gemini"), b.build());
        server.expect(requestTo("https://gemini.example/v1beta/models/gemini-test:generateContent"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("x-goog-api-key", "g-key"))
                .andExpect(jsonPath("$.generationConfig.responseMimeType").value("application/json"))
                .andExpect(jsonPath("$.systemInstruction.parts[0].text").value("SYS"))
                .andExpect(jsonPath("$.contents[0].parts[0].text").value("USER"))
                .andRespond(withSuccess("{\"candidates\":[{\"content\":{\"parts\":[{\"text\":\"{\\\"summary\\\":\\\"ok\\\"}\"}]}}]}", MediaType.APPLICATION_JSON));
        assertThat(c.completeJson("SYS", "USER")).isEqualTo("{\"summary\":\"ok\"}");
        assertThat(c.provider()).isEqualTo("gemini");
        server.verify();
    }

    @Test
    void geminiRetriesHighDemandAndSkipsThoughtParts() {
        RestClient.Builder b = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(b).build();
        LlmClient c = new LlmClient(props("gemini"), b.build());
        server.expect(requestTo("https://gemini.example/v1beta/models/gemini-test:generateContent"))
                .andRespond(withStatus(org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE));
        server.expect(requestTo("https://gemini.example/v1beta/models/gemini-test:generateContent"))
                .andRespond(withSuccess("{\"candidates\":[{\"content\":{\"parts\":[{\"text\":\"thinking...\",\"thought\":true},{\"text\":\"{\\\"a\\\":1}\"}]}}]}", MediaType.APPLICATION_JSON));
        assertThat(c.completeJson("SYS", "USER")).isEqualTo("{\"a\":1}");
        server.verify();
    }

    @Test
    void fallsBackToNextModelWhenFirstIsUnavailable() {
        AiProperties two = new AiProperties("gemini", new AiProperties.Provider("g-key", "busy-model, good-model", "https://gemini.example/v1beta"), null, Duration.ofSeconds(5), 10);
        RestClient.Builder b = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(b).build();
        LlmClient c = new LlmClient(two, b.build());
        for (int i = 0; i < 2; i++) {
            server.expect(requestTo("https://gemini.example/v1beta/models/busy-model:generateContent"))
                    .andRespond(withStatus(org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE));
        }
        server.expect(requestTo("https://gemini.example/v1beta/models/good-model:generateContent"))
                .andRespond(withSuccess("{\"candidates\":[{\"content\":{\"parts\":[{\"text\":\"{}\"}]}}]}", MediaType.APPLICATION_JSON));
        LlmClient.Completion r = c.complete("s", "u");
        assertThat(r.model()).isEqualTo("good-model");
        assertThat(c.models()).containsExactly("busy-model", "good-model");
        server.verify();
    }

    @Test
    void grokRequestAndResponse() {
        RestClient.Builder b = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(b).build();
        LlmClient c = new LlmClient(props("grok"), b.build());
        server.expect(requestTo("https://grok.example/v1/chat/completions"))
                .andExpect(header("Authorization", "Bearer x-key"))
                .andExpect(jsonPath("$.model").value("grok-test"))
                .andExpect(jsonPath("$.response_format.type").value("json_object"))
                .andExpect(jsonPath("$.messages[0].role").value("system"))
                .andRespond(withSuccess("{\"choices\":[{\"message\":{\"content\":\"{}\"}}]}", MediaType.APPLICATION_JSON));
        assertThat(c.completeJson("SYS", "USER")).isEqualTo("{}");
        server.verify();
    }

    @Test
    void providerErrorsAndMissingKeysAreReported() {
        RestClient.Builder b = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(b).build();
        LlmClient c = new LlmClient(props("gemini"), b.build());
        // transient 5xx is retried once per model before giving up
        for (int i = 0; i < 2; i++) {
            server.expect(requestTo("https://gemini.example/v1beta/models/gemini-test:generateContent")).andRespond(withServerError());
        }
        assertThatThrownBy(() -> c.completeJson("s", "u")).isInstanceOf(MlServiceException.class);
        server.verify();

        AiProperties noKey = new AiProperties("gemini", new AiProperties.Provider("", "m", null), null, null, 0);
        assertThat(noKey.activeProvider()).isEqualTo("none");
        assertThatThrownBy(() -> new LlmClient(noKey, RestClient.builder().build()).completeJson("s", "u")).isInstanceOf(MlServiceException.class);
    }
}
