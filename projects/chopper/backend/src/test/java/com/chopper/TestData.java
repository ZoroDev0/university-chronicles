package com.chopper;

import com.chopper.dto.PatientFeatures;
import com.chopper.dto.PredictionDtos.*;

import java.util.List;

public final class TestData {

    private TestData() {
    }

    public static PatientFeatures patient() {
        return new PatientFeatures(2, 138.0, 62.0, 35.0, 0.0, 33.6, 0.127, 47);
    }

    public static final String PATIENT_JSON = """
            {"Pregnancies":2,"Glucose":138,"BloodPressure":62,"SkinThickness":35,"Insulin":0,
             "BMI":33.6,"DiabetesPedigreeFunction":0.127,"Age":47}""";

    public static MlPrediction mlPrediction() {
        return new MlPrediction("random_forest", "Random Forest", "1.0.0", 1, "Diabetic (class 1)", 0.62, 0.24, "raw",
                List.of("Insulin"),
                new MlExplanation("SHAP", "TreeExplainer", "probability", 0.31, 0.62,
                        List.of(new MlContribution("Glucose", 138, 0.18, "increases"),
                                new MlContribution("BMI", 33.6, 0.07, "increases"),
                                new MlContribution("Age", 47, 0.05, "increases"),
                                new MlContribution("Pregnancies", 2, -0.01, "decreases")),
                        "text", "note"),
                "Notice: ...");
    }

    public static final String ML_PREDICTION_JSON = """
            {"model_name":"random_forest","display_name":"Random Forest","model_version":"1.0.0","predicted_class":1,
             "predicted_label":"Diabetic (class 1)","probability":0.62,"threshold":0.24,"calibration_method":"raw",
             "features_treated_as_missing":["Insulin"],
             "explanation":{"method":"SHAP","explainer":"TreeExplainer","output_space":"probability","base_value":0.31,
               "explained_output":0.62,"contributions":[{"feature":"Glucose","value":138,"shap_value":0.18,"direction":"increases"}],
               "text":"t","note":"n"},
             "disclaimer":"Notice: This predictive engine is designed strictly for educational and academic evaluation purposes."}""";
}
