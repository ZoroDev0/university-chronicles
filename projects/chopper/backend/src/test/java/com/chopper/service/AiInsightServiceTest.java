package com.chopper.service;

import com.chopper.TestData;
import com.chopper.client.LlmClient;
import com.chopper.client.MlServiceClient;
import com.chopper.config.AiProperties;
import com.chopper.config.ChopperProperties;
import com.chopper.dto.AiInsightDtos.AiInsightRequest;
import com.chopper.dto.AiInsightDtos.AiInsightResponse;
import com.chopper.exception.Exceptions.MlServiceException;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

import java.time.Duration;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

class AiInsightServiceTest {

    private final MlServiceClient ml = mock(MlServiceClient.class);
    private final LlmClient llm = mock(LlmClient.class);

    private static ChopperProperties props() {
        return new ChopperProperties(
                new ChopperProperties.MlService("http://ml", Duration.ofSeconds(1), Duration.ofSeconds(1)),
                new ChopperProperties.Predictions(true, false), new ChopperProperties.Sync(false, 1, Duration.ofSeconds(1)),
                new ChopperProperties.Security("admin", "pw"), List.of(), "Notice: test disclaimer");
    }

    private AiInsightService service(String provider) {
        AiProperties ai = new AiProperties(provider, new AiProperties.Provider("g-key", "gemini-test", null),
                new AiProperties.Provider("x-key", "grok-test", null), Duration.ofSeconds(5), 10);
        when(ml.predict(any())).thenReturn(TestData.mlPrediction());
        when(llm.model()).thenReturn(provider.equals("grok") ? "grok-test" : "gemini-test");
        return new AiInsightService(ml, llm, ai, props(), JsonMapper.builder().build());
    }

    private void stubLlm(String text) {
        when(llm.complete(anyString(), anyString())).thenReturn(new LlmClient.Completion(text, "gemini-test"));
    }

    private static final AiInsightRequest REQ = new AiInsightRequest(null, TestData.patient());

    @Test
    void builtInExplanationWhenNoProviderConfigured() {
        AiInsightResponse r = service("none").explain(REQ);
        assertThat(r.source()).isEqualTo("built-in");
        assertThat(r.note()).contains("No AI key");
        assertThat(r.summary()).contains("above its screening threshold").contains("not a diagnosis");
        assertThat(r.factors()).hasSize(4);
        assertThat(r.factors().get(0).feature()).isEqualTo("Glucose");
        assertThat(r.factors().get(0).explanation()).contains("138 mg/dL").contains("below 140");
        assertThat(r.habits()).hasSize(6);
        assertThat(r.disclaimer()).isEqualTo("Notice: test disclaimer");
        verify(llm, never()).complete(anyString(), anyString());
    }

    @Test
    void validAiAnswerIsParsed() {
        stubLlm("""
                {"summary":"The model's output is above its screening threshold, mainly because of the glucose value.",
                 "factors":[{"feature":"Glucose","explanation":"A 2-hour glucose of 138 mg/dL pushed the score up."},
                            {"feature":"BMI","explanation":"BMI in the obesity range also raised the score."}],
                 "habits":[{"title":"Balanced plate","detail":"Half vegetables, quarter protein, quarter whole grains."},
                           {"title":"Walk after meals","detail":"Short walks help the body use sugar."},
                           {"title":"Water first","detail":"Prefer water to sugary drinks."}],
                 "whenToSeeDoctor":"Ask a clinician about an HbA1c test."}""");
        AiInsightResponse r = service("gemini").explain(REQ);
        assertThat(r.source()).isEqualTo("gemini");
        assertThat(r.model()).isEqualTo("gemini-test");
        assertThat(r.factors()).hasSize(2);
        assertThat(r.factors().get(0).value()).isEqualTo("138");
        assertThat(r.factors().get(0).direction()).isEqualTo("increases");
        assertThat(r.habits()).hasSize(3);
        assertThat(r.note()).isNull();
    }

    @Test
    void unsafeAiAnswerFallsBackToBuiltIn() {
        stubLlm("""
                {"summary":"Cinnamon cures diabetes, so you can stop taking your medication.",
                 "factors":[{"feature":"Glucose","explanation":"x"}],
                 "habits":[{"title":"a","detail":"b"},{"title":"c","detail":"d"},{"title":"e","detail":"f"}],
                 "whenToSeeDoctor":"y"}""");
        AiInsightResponse r = service("gemini").explain(REQ);
        assertThat(r.source()).isEqualTo("built-in");
        assertThat(r.note()).contains("did not pass validation");
    }

    @Test
    void individualUnsafeHabitsAreDropped() {
        stubLlm("""
                {"summary":"The model's output is above its threshold.",
                 "factors":[{"feature":"Glucose","explanation":"Glucose raised the score."}],
                 "habits":[{"title":"Try berberine","detail":"Take 500 mg daily."},
                           {"title":"Balanced plate","detail":"Vegetables first."},
                           {"title":"Move daily","detail":"Brisk walking most days."},
                           {"title":"Sleep well","detail":"Aim for 7-9 hours."}],
                 "whenToSeeDoctor":"See a clinician for an HbA1c test."}""");
        AiInsightResponse r = service("grok").explain(REQ);
        assertThat(r.source()).isEqualTo("grok");
        assertThat(r.habits()).extracting(h -> h.title()).containsExactly("Balanced plate", "Move daily", "Sleep well");
    }

    @Test
    void malformedOrFailingAiFallsBack() {
        stubLlm("not json");
        assertThat(service("gemini").explain(REQ).source()).isEqualTo("built-in");
        when(llm.complete(anyString(), anyString())).thenThrow(new MlServiceException("timeout"));
        AiInsightResponse r = service("gemini").explain(REQ);
        assertThat(r.source()).isEqualTo("built-in");
        assertThat(r.note()).contains("unavailable");
    }

    @Test
    void promptContainsOnlyStructuredDataAndSafetyRules() {
        AiInsightService s = service("gemini");
        String prompt = s.userPrompt(TestData.patient(), TestData.mlPrediction(), TestData.mlPrediction().explanation().contributions());
        assertThat(prompt).contains("2-hour plasma glucose (OGTT): 138 mg/dL").contains("ABOVE the threshold").contains("Not measured").contains("Glucose = 138: +0.1800");
        assertThat(AiInsightService.SYSTEM_PROMPT).contains("Never say or imply the person has diabetes").contains("NEVER mention medicines, supplements");
    }

    @Test
    void negatedDiagnosisWordingIsAllowedButClaimsAreNot() {
        assertThat(AiInsightService.unsafe("This does not mean you have diabetes.")).isFalse();
        assertThat(AiInsightService.unsafe("It is not a diagnosis of diabetes.")).isFalse();
        assertThat(AiInsightService.unsafe("Unfortunately you have diabetes.")).isTrue();
        assertThat(AiInsightService.unsafe("You are diabetic and should rest.")).isTrue();
    }

    @Test
    void looselyNamedFactorsAreMappedToDatasetFeatures() {
        assertThat(AiInsightService.canonicalFeature("2-hour plasma glucose (138 mg/dL)")).isEqualTo("Glucose");
        assertThat(AiInsightService.canonicalFeature("Diabetes pedigree function (0.127)")).isEqualTo("DiabetesPedigreeFunction");
        assertThat(AiInsightService.canonicalFeature("BMI (33.6 kg/m2)")).isEqualTo("BMI");
        assertThat(AiInsightService.canonicalFeature("Age (47 years)")).isEqualTo("Age");
    }

    @Test
    void safetyFilterAllowsUnitsButBlocksDosesAndCures() {
        assertThat(AiInsightService.UNSAFE.matcher("A glucose of 138 mg/dL is above 140 mg/dL? no").find()).isFalse();
        assertThat(AiInsightService.UNSAFE.matcher("take 500 mg of it").find()).isTrue();
        assertThat(AiInsightService.UNSAFE.matcher("this reverses diabetes").find()).isTrue();
        assertThat(AiInsightService.unsafe("Stop taking your insulin")).isTrue();
        assertThat(AiInsightService.UNSAFE.matcher("Walk 30 minutes after dinner").find()).isFalse();
    }
}
