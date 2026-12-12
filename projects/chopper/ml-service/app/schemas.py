"""Request/response models. Feature ranges come from config/chopper.yaml."""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

from training.artifacts import MODEL_SPECS
from training.config import load_config

ModelName = Literal[tuple(MODEL_SPECS)]  # type: ignore[valid-type]
_RANGES = load_config().input_ranges


class PatientFeatures(BaseModel):
    """The eight Pima input features. 0 for Glucose/BloodPressure/SkinThickness/Insulin/BMI means 'not measured'."""

    model_config = ConfigDict(extra="forbid", json_schema_extra={"example": {
        "Pregnancies": 2, "Glucose": 138, "BloodPressure": 62, "SkinThickness": 35, "Insulin": 0,
        "BMI": 33.6, "DiabetesPedigreeFunction": 0.127, "Age": 47}})

    Pregnancies: int = Field(..., description="Number of pregnancies (count)")
    Glucose: float = Field(..., description="2-h OGTT plasma glucose (mg/dL); 0 = not measured")
    BloodPressure: float = Field(..., description="Diastolic blood pressure (mm Hg); 0 = not measured")
    SkinThickness: float = Field(..., description="Triceps skinfold thickness (mm); 0 = not measured")
    Insulin: float = Field(..., description="2-h serum insulin (µU/mL); 0 = not measured")
    BMI: float = Field(..., description="Body mass index (kg/m²); 0 = not measured")
    DiabetesPedigreeFunction: float = Field(..., description="Diabetes pedigree function (unitless)")
    Age: int = Field(..., description="Age (years)")

    @model_validator(mode="after")
    def check_ranges(self):
        errors = []
        for name, (lo, hi) in _RANGES.items():
            v = getattr(self, name)
            if not (lo <= v <= hi):
                errors.append(f"{name}={v} outside accepted range [{lo:g}, {hi:g}]")
        if errors:
            raise ValueError("; ".join(errors))
        return self


class PredictRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", protected_namespaces=())
    model: ModelName | None = Field(None, description="Model name; default = model selected in notebook 08")
    features: PatientFeatures
    top_k: int = Field(8, ge=1, le=8, description="Number of SHAP contributions to return")


class BatchPredictRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", protected_namespaces=())
    model: ModelName | None = None
    records: list[PatientFeatures] = Field(..., min_length=1, max_length=500)
    include_explanations: bool = False
    top_k: int = Field(3, ge=1, le=8)


class Contribution(BaseModel):
    feature: str
    value: float
    shap_value: float
    direction: str


class Explanation(BaseModel):
    method: str
    explainer: str
    output_space: str
    base_value: float
    explained_output: float
    contributions: list[Contribution]
    text: str
    note: str


class PredictionResult(BaseModel):
    model_config = ConfigDict(protected_namespaces=())
    model_name: str
    display_name: str
    model_version: str
    predicted_class: int
    predicted_label: str
    probability: float = Field(..., description="Model probability of the diabetic class (not a clinically validated risk)")
    threshold: float
    calibration_method: str
    features_treated_as_missing: list[str]
    explanation: Explanation | None = None


class PredictResponse(PredictionResult):
    disclaimer: str


class BatchPredictResponse(BaseModel):
    model_config = ConfigDict(protected_namespaces=())
    model_name: str
    count: int
    results: list[PredictionResult]
    disclaimer: str
