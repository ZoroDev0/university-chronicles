"""Leakage-safe preprocessing building blocks.

Every learned statistic (median, mean, std) lives inside a scikit-learn Pipeline so
it is re-fitted on the training folds only during cross-validation.
"""
from __future__ import annotations

import numpy as np
import pandas as pd
from sklearn.base import BaseEstimator, TransformerMixin
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler

FEATURES = [
    "Pregnancies",
    "Glucose",
    "BloodPressure",
    "SkinThickness",
    "Insulin",
    "BMI",
    "DiabetesPedigreeFunction",
    "Age",
]
INVALID_ZERO_FEATURES = ["Glucose", "BloodPressure", "SkinThickness", "Insulin", "BMI"]


class ZeroAsMissing(BaseEstimator, TransformerMixin):
    """Replace physiologically impossible zeros with NaN.

    Stateless: it learns nothing from data, so it cannot leak information.
    ``Pregnancies`` (legitimately 0) is never touched.
    """

    def __init__(self, columns=None, feature_names=None):
        self.columns = columns
        self.feature_names = feature_names

    def fit(self, X, y=None):
        names = self.feature_names or (list(X.columns) if hasattr(X, "columns") else FEATURES)
        cols = self.columns if self.columns is not None else INVALID_ZERO_FEATURES
        self.feature_names_in_ = np.asarray(names, dtype=object)
        self.indices_ = [names.index(c) for c in cols]
        self.n_features_in_ = len(names)
        return self

    def transform(self, X):
        arr = X.to_numpy(dtype=float, copy=True) if isinstance(X, pd.DataFrame) else np.array(X, dtype=float, copy=True)
        sub = arr[:, self.indices_]
        sub[sub == 0] = np.nan
        arr[:, self.indices_] = sub
        return arr

    def get_feature_names_out(self, input_features=None):
        return self.feature_names_in_


def preprocessing_steps(scale: bool) -> list[tuple[str, object]]:
    """Steps placed in front of every estimator.

    zero_to_nan -> median imputation -> (optional) standardisation
    """
    steps: list[tuple[str, object]] = [
        ("zero_to_nan", ZeroAsMissing(columns=INVALID_ZERO_FEATURES, feature_names=FEATURES)),
        ("imputer", SimpleImputer(strategy="median")),
    ]
    if scale:
        steps.append(("scaler", StandardScaler()))
    return steps


def imputed_features(pipeline, X) -> np.ndarray:
    """Values after zero->NaN and median imputation (original units, unscaled)."""
    return pipeline.named_steps["imputer"].transform(pipeline.named_steps["zero_to_nan"].transform(X))


def model_input(pipeline, X) -> np.ndarray:
    """Exactly what the final estimator receives (imputed and, if present, scaled)."""
    return pipeline[:-1].transform(X)
