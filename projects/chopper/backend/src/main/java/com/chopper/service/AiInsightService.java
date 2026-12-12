package com.chopper.service;

import com.chopper.client.LlmClient;
import com.chopper.client.MlServiceClient;
import com.chopper.config.AiProperties;
import com.chopper.config.ChopperProperties;
import com.chopper.dto.AiInsightDtos.*;
import com.chopper.dto.PatientFeatures;
import com.chopper.dto.PredictionDtos.MlContribution;
import com.chopper.dto.PredictionDtos.MlPredictRequest;
import com.chopper.dto.PredictionDtos.MlPrediction;
import com.chopper.exception.Exceptions.MlServiceException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Turns a model result into a plain-language, educational explanation.
 *
 * <p>Safety design:
 * <ul>
 *   <li>The prediction is recomputed server-side from validated numbers; the LLM only ever sees structured data.</li>
 *   <li>The system prompt forbids diagnosis language, medicines, supplements, herbal "cures" and dosages.</li>
 *   <li>Every LLM answer is parsed as JSON, length-limited and filtered; unsafe items are dropped, and an unsafe
 *       or malformed answer falls back to the built-in, rule-based explanation.</li>
 * </ul>
 */
@Service
public class AiInsightService {

    private static final Logger log = LoggerFactory.getLogger(AiInsightService.class);

    /** Phrases that must never reach the user (treatment changes, cures, supplements, dosing). */
    static final Pattern UNSAFE = Pattern.compile(
            "(stop|skip|reduce|discontinue|replace|instead of)\\s+(taking\\s+)?(your\\s+)?(insulin|metformin|medication|medicine|treatment|tablets)"
                    + "|\\bcures?\\b|\\breverses?\\s+diabetes|\\bsupplements?\\b|\\bcinnamon\\b|bitter\\s*(gourd|melon)|\\bfenugreek\\b|\\bberberine\\b"
                    + "|\\bherbal\\b|\\bayurved|\\b\\d+(\\.\\d+)?\\s*(mg|mcg|g|ml|iu|units?)\\b(?!\\s*/)|\\bdosage|\\bdose\\b",
            Pattern.CASE_INSENSITIVE);

    /** Diagnosis wording; allowed only when negated ("this does not mean you have diabetes"). */
    static final Pattern DIAGNOSIS = Pattern.compile(
            "you (have|definitely have|are suffering from) diabetes|you are diabetic|diagnos(is|ed) (of|with) diabetes",
            Pattern.CASE_INSENSITIVE);
    private static final Pattern NEGATION = Pattern.compile(
            "(\\bnot\\b|n't\\b|\\bno\\b|\\bnever\\b|\\bwithout\\b|\\bnor\\b|\\bcannot\\b)[^.;]{0,40}$", Pattern.CASE_INSENSITIVE);

    /** True when the text contains forbidden advice or an un-negated diagnosis claim. */
    static boolean unsafe(String text) {
        if (text == null) return false;
        if (UNSAFE.matcher(text).find()) return true;
        java.util.regex.Matcher m = DIAGNOSIS.matcher(text);
        while (m.find()) {
            String before = text.substring(Math.max(0, m.start() - 60), m.start());
            if (!NEGATION.matcher(before).find()) return true;
        }
        return false;
    }

    static final java.util.Map<String, String> FEATURE_ALIASES = new java.util.LinkedHashMap<>();
    static {
        FEATURE_ALIASES.put("pedigree", "DiabetesPedigreeFunction");
        FEATURE_ALIASES.put("family", "DiabetesPedigreeFunction");
        FEATURE_ALIASES.put("glucose", "Glucose");
        FEATURE_ALIASES.put("insulin", "Insulin");
        FEATURE_ALIASES.put("body mass", "BMI");
        FEATURE_ALIASES.put("bmi", "BMI");
        FEATURE_ALIASES.put("blood pressure", "BloodPressure");
        FEATURE_ALIASES.put("bloodpressure", "BloodPressure");
        FEATURE_ALIASES.put("skin", "SkinThickness");
        FEATURE_ALIASES.put("pregnan", "Pregnancies");
        FEATURE_ALIASES.put("age", "Age");
    }

    /** Map an LLM-written factor name onto the dataset feature it refers to. */
    static String canonicalFeature(String name) {
        String n = name.toLowerCase(Locale.ROOT);
        for (var e : FEATURE_ALIASES.entrySet()) {
            if (n.contains(e.getKey())) return e.getValue();
        }
        return name;
    }

    static final String SYSTEM_PROMPT = """
            You are a careful health-education writer for CHOPPER, an EDUCATIONAL machine-learning demo trained on the
            Pima Indians Diabetes dataset. You explain a model's screening output in plain language to a layperson.
            Strict rules:
            - Never say or imply the person has diabetes. Say "the model's output is above/below its screening threshold".
            - Explain only using the measurements and SHAP contributions provided. SHAP shows how the model responded,
              not causes. Do not invent values.
            - Healthy habits must be general, evidence-based lifestyle guidance (eating pattern, physical activity, sleep,
              stress, weight, regular check-ups). NEVER mention medicines, supplements, herbs, spices, "natural cures",
              specific products, doses or anything that "cures" or "reverses" diabetes. Never suggest changing or
              stopping any treatment.
            - Always recommend confirming with a qualified clinician (e.g. fasting glucose or HbA1c tests).
            - If 2-hour glucose is 200 mg/dL or higher, say that this level should be checked by a doctor promptly.
            - Plain, calm, non-alarming tone. Short sentences. No markdown. Address the reader as "you".
            Respond with ONLY a JSON object of this shape:
            {"summary": string (2-3 sentences),
             "factors": [{"feature": one of "Pregnancies","Glucose","BloodPressure","SkinThickness","Insulin","BMI",
                          "DiabetesPedigreeFunction","Age" (exact spelling),
                          "explanation": string (1-2 sentences)}] (the 3-4 most influential inputs),
             "habits": [{"title": string (max 6 words), "detail": string (1-2 sentences)}] (4-6 items),
             "whenToSeeDoctor": string (1-2 sentences)}
            """;

    private final MlServiceClient ml;
    private final LlmClient llm;
    private final AiProperties ai;
    private final ChopperProperties props;
    private final ObjectMapper json;

    public AiInsightService(MlServiceClient ml, LlmClient llm, AiProperties ai, ChopperProperties props, ObjectMapper json) {
        this.ml = ml;
        this.llm = llm;
        this.ai = ai;
        this.props = props;
        this.json = json;
    }

    public AiStatus status() {
        String p = ai.activeProvider();
        return new AiStatus(p, !"none".equals(p), "none".equals(p) ? null : String.join(", ", llm.models()), ai.requestsPerMinute());
    }

    public AiInsightResponse explain(AiInsightRequest req) {
        MlPrediction p = ml.predict(new MlPredictRequest(req.model(), req.features(), 8));
        if (p == null) {
            throw new MlServiceException("Empty response from ML service");
        }
        List<MlContribution> contribs = p.explanation() == null ? List.of() : p.explanation().contributions();
        String provider = ai.activeProvider();
        String note = null;
        if (!"none".equals(provider)) {
            try {
                LlmClient.Completion c = llm.complete(SYSTEM_PROMPT, userPrompt(req.features(), p, contribs));
                AiInsightResponse parsed = parse(c.text(), p, contribs, provider, c.model());
                if (parsed != null) {
                    return parsed;
                }
                note = "The AI answer did not pass validation, so the built-in explanation is shown.";
            } catch (RuntimeException e) {
                log.warn("AI insight failed ({}), using built-in explanation", e.getMessage());
                note = "The AI service was unavailable, so the built-in explanation is shown.";
            }
        } else {
            note = "No AI key is configured yet — this explanation was generated by CHOPPER's built-in rules.";
        }
        return builtIn(req.features(), p, contribs, note);
    }

    // ------------------------------------------------------------------ prompt
    String userPrompt(PatientFeatures f, MlPrediction p, List<MlContribution> contribs) {
        StringBuilder sb = new StringBuilder();
        sb.append("Measurements (0 means not measured for glucose, blood pressure, skinfold, insulin and BMI):\n");
        sb.append("- Pregnancies: ").append(f.pregnancies()).append('\n');
        sb.append("- 2-hour plasma glucose (OGTT): ").append(fmt(f.glucose())).append(" mg/dL\n");
        sb.append("- Diastolic blood pressure: ").append(fmt(f.bloodPressure())).append(" mm Hg\n");
        sb.append("- Triceps skinfold: ").append(fmt(f.skinThickness())).append(" mm\n");
        sb.append("- 2-hour serum insulin: ").append(fmt(f.insulin())).append(" uU/mL\n");
        sb.append("- BMI: ").append(fmt(f.bmi())).append(" kg/m2\n");
        sb.append("- Diabetes pedigree function (family-history score): ").append(fmt(f.diabetesPedigreeFunction())).append('\n');
        sb.append("- Age: ").append(f.age()).append(" years\n\n");
        sb.append(String.format(Locale.ROOT, "Model: %s. Model probability of the diabetic class: %.1f%%. Screening threshold: %.0f%%. Output is %s the threshold.%n",
                p.displayName(), p.probability() * 100, p.threshold() * 100, p.predictedClass() == 1 ? "ABOVE" : "BELOW"));
        if (p.featuresTreatedAsMissing() != null && !p.featuresTreatedAsMissing().isEmpty()) {
            sb.append("Not measured (filled with typical training values): ").append(String.join(", ", p.featuresTreatedAsMissing())).append('\n');
        }
        sb.append("SHAP contributions (positive pushed towards the diabetic class), largest first:\n");
        for (MlContribution c : contribs) {
            sb.append(String.format(Locale.ROOT, "- %s = %s: %+.4f%n", c.feature(), fmt(c.value()), c.shapValue()));
        }
        return sb.toString();
    }

    // ------------------------------------------------------------------ parsing + safety
    AiInsightResponse parse(String raw, MlPrediction p, List<MlContribution> contribs, String provider) {
        return parse(raw, p, contribs, provider, llm.model());
    }

    AiInsightResponse parse(String raw, MlPrediction p, List<MlContribution> contribs, String provider, String usedModel) {
        JsonNode node;
        try {
            String cleaned = raw.strip();
            if (cleaned.startsWith("```")) {
                cleaned = cleaned.replaceAll("^```[a-zA-Z]*\\s*", "").replaceAll("```\\s*$", "");
            }
            node = json.readTree(cleaned);
        } catch (RuntimeException e) {
            log.info("AI answer rejected: not valid JSON");
            return null;
        }
        String summary = clip(node.path("summary").asString(""), 600);
        if (summary.isBlank() || unsafe(summary)) {
            log.info("AI answer rejected: {}", summary.isBlank() ? "missing summary" : "unsafe summary");
            return null;
        }
        List<Factor> factors = new ArrayList<>();
        for (JsonNode f : node.path("factors")) {
            String feature = clip(f.path("feature").asString(""), 40);
            String expl = clip(f.path("explanation").asString(""), 400);
            if (feature.isBlank() || expl.isBlank() || unsafe(expl)) continue;
            String canon = canonicalFeature(feature);
            MlContribution c = contribs.stream().filter(x -> x.feature().equalsIgnoreCase(canon)).findFirst().orElse(null);
            factors.add(new Factor(c == null ? feature : c.feature(), c == null ? "" : fmt(c.value()), c == null ? "" : direction(c), expl));
            if (factors.size() == 4) break;
        }
        List<Habit> habits = new ArrayList<>();
        for (JsonNode h : node.path("habits")) {
            String title = clip(h.path("title").asString(""), 60);
            String detail = clip(h.path("detail").asString(""), 300);
            if (title.isBlank() || detail.isBlank() || unsafe(title + " " + detail)) continue;
            habits.add(new Habit(title, detail));
            if (habits.size() == 6) break;
        }
        String doctor = clip(node.path("whenToSeeDoctor").asString(""), 400);
        if (factors.isEmpty() || habits.size() < 3 || doctor.isBlank() || unsafe(doctor)) {
            log.info("AI answer rejected: factors={}, habits={}, doctorOk={}", factors.size(), habits.size(), !doctor.isBlank() && !unsafe(doctor));
            return null;
        }
        return new AiInsightResponse(provider, usedModel, OffsetDateTime.now(), p.displayName(), p.predictedClass(),
                p.probability(), p.threshold(), summary, factors, habits, doctor, null, props.disclaimer());
    }

    // ------------------------------------------------------------------ built-in explanation
    AiInsightResponse builtIn(PatientFeatures f, MlPrediction p, List<MlContribution> contribs, String note) {
        boolean above = p.predictedClass() == 1;
        String summary = String.format(Locale.ROOT,
                "The %s model gave a probability of %.0f%%, which is %s its screening threshold of %.0f%%. %s "
                        + "This is a model output for learning purposes, not a diagnosis.",
                p.displayName(), p.probability() * 100, above ? "above" : "below", p.threshold() * 100,
                above ? "In a screening setting this would suggest confirmatory testing with a clinician."
                        : "The measurements look more like the non-diabetic patients the model learned from.");
        List<Factor> factors = contribs.stream().limit(4)
                .map(c -> new Factor(c.feature(), fmt(c.value()), direction(c), factorText(c, f, p.featuresTreatedAsMissing())))
                .toList();
        double g = f.glucose() == null ? 0 : f.glucose();
        String doctor = g >= 200
                ? "A 2-hour glucose of 200 mg/dL or higher should be checked by a doctor promptly. Ask about confirmatory tests such as fasting glucose or HbA1c."
                : above
                ? "Talk to a doctor or nurse about a confirmatory test such as fasting glucose or HbA1c, especially if you have symptoms like unusual thirst, frequent urination or tiredness."
                : "Keep up regular health check-ups. See a doctor if you notice unusual thirst, frequent urination, blurred vision or unexplained tiredness.";
        return new AiInsightResponse("built-in", null, OffsetDateTime.now(), p.displayName(), p.predictedClass(),
                p.probability(), p.threshold(), summary, factors, HABITS, doctor, note, props.disclaimer());
    }

    static final List<Habit> HABITS = List.of(
            new Habit("Build a balanced plate", "Fill half the plate with vegetables, a quarter with lean protein and a quarter with whole grains or other high-fibre starches."),
            new Habit("Choose water over sugary drinks", "Sugary drinks raise blood sugar quickly; water, unsweetened tea or coffee are better everyday choices."),
            new Habit("Move most days", "Aim for about 150 minutes of moderate activity a week, such as brisk walking, plus a few short walks after meals."),
            new Habit("Keep a healthy weight", "If weight is above the healthy range, even a modest loss of 5-7% is linked to better blood-sugar control."),
            new Habit("Sleep and manage stress", "Regular 7-9 hour sleep and stress-reducing routines help the body regulate blood sugar."),
            new Habit("Keep regular check-ups", "Routine checks of blood sugar, blood pressure and weight help spot changes early."));

    String factorText(MlContribution c, PatientFeatures f, List<String> missing) {
        boolean up = c.shapValue() > 0;
        String push = up ? "pushed the model towards the diabetic class" : "pushed the model away from the diabetic class";
        if (missing != null && missing.stream().anyMatch(m -> m.equalsIgnoreCase(c.feature()))) {
            return c.feature() + " was not measured, so a typical value from the training data was used; it " + push + " only slightly.";
        }
        double v = c.value();
        return switch (c.feature()) {
            case "Glucose" -> String.format(Locale.ROOT, "A 2-hour glucose of %s mg/dL %s. For this test, below 140 is usually considered normal and 140-199 suggests prediabetes; glucose is the strongest signal for every CHOPPER model.", fmt(v), push);
            case "BMI" -> String.format(Locale.ROOT, "A BMI of %s kg/m² (%s) %s. Higher body weight is a well-known risk factor for type 2 diabetes.",
                    fmt(v), v >= 30 ? "obesity range" : v >= 25 ? "overweight range" : "healthy range", push);
            case "Age" -> String.format(Locale.ROOT, "At %s years, age %s. Diabetes risk rises with age, and many guidelines recommend screening adults from 35.", fmt(v), push);
            case "DiabetesPedigreeFunction" -> String.format(Locale.ROOT, "The family-history score of %s %s. A family history of diabetes increases risk.", fmt(v), push);
            case "Pregnancies" -> String.format(Locale.ROOT, "%s pregnancies %s. In this dataset more pregnancies were associated with higher risk (for example through gestational diabetes).", fmt(v), push);
            case "BloodPressure" -> String.format(Locale.ROOT, "A diastolic blood pressure of %s mm Hg %s. High blood pressure often occurs together with diabetes risk.", fmt(v), push);
            case "Insulin" -> String.format(Locale.ROOT, "A 2-hour insulin of %s µU/mL %s; insulin levels help the model gauge how the body handles sugar.", fmt(v), push);
            case "SkinThickness" -> String.format(Locale.ROOT, "A triceps skinfold of %s mm %s; it is a rough measure of body fat.", fmt(v), push);
            default -> c.feature() + " " + push + ".";
        };
    }

    private static String direction(MlContribution c) {
        return c.shapValue() > 0 ? "increases" : c.shapValue() < 0 ? "decreases" : "neutral";
    }

    static String fmt(Double v) {
        if (v == null) return "–";
        return v == Math.rint(v) ? String.valueOf(v.longValue()) : String.format(Locale.ROOT, "%.3g", v);
    }

    static String fmt(Integer v) {
        return v == null ? "–" : String.valueOf(v);
    }

    private static String clip(String s, int max) {
        String t = s == null ? "" : s.replaceAll("[\\r\\n]+", " ").replaceAll("<[^>]*>", "").strip();
        return t.length() > max ? t.substring(0, max - 1) + "…" : t;
    }
}
