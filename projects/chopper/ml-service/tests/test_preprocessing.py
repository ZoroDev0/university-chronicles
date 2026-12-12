import numpy as np
import pandas as pd
from sklearn.pipeline import Pipeline

from training.data import load_pima, load_split
from training.preprocessing import FEATURES, INVALID_ZERO_FEATURES, ZeroAsMissing, preprocessing_steps


def test_dataset_loads_with_expected_shape(cfg):
    df = load_pima(cfg)
    assert df.shape == (768, 9)
    assert set(df["Outcome"].unique()) == {0, 1}
    assert int(df["Outcome"].sum()) == 268


def test_missing_dataset_gives_setup_instructions(monkeypatch, tmp_path):
    from training import config as c
    from training.data import DatasetNotFoundError

    monkeypatch.setenv("CHOPPER_PIMA_PATH", str(tmp_path / "absent.csv"))
    try:
        load_pima(c.load_config())
        raise AssertionError("expected DatasetNotFoundError")
    except DatasetNotFoundError as e:
        assert "kaggle.com" in str(e) and "never substitutes synthetic data" in str(e)


def test_zero_as_missing_only_touches_invalid_features():
    X = pd.DataFrame([[0, 0, 0, 0, 0, 0, 0.5, 30]], columns=FEATURES)
    out = ZeroAsMissing(INVALID_ZERO_FEATURES, FEATURES).fit(X).transform(X)
    for i, f in enumerate(FEATURES):
        assert np.isnan(out[0, i]) == (f in INVALID_ZERO_FEATURES)
    assert out[0, FEATURES.index("Pregnancies")] == 0


def test_imputer_learns_medians_from_training_data_only():
    X_train, _, _, _ = load_split()
    pre = Pipeline(preprocessing_steps(scale=False)).fit(X_train)
    med = pre.named_steps["imputer"].statistics_
    for f in INVALID_ZERO_FEATURES:
        assert med[FEATURES.index(f)] == X_train[f].replace(0, np.nan).median()


def test_split_is_stratified_and_disjoint():
    X_train, X_test, y_train, y_test = load_split()
    assert len(X_train) == 614 and len(X_test) == 154
    assert set(X_train.index).isdisjoint(X_test.index)
    assert abs(y_train.mean() - y_test.mean()) < 0.01


def test_scaled_pipeline_output_is_standardised_and_complete():
    X_train, *_ = load_split()
    Z = Pipeline(preprocessing_steps(scale=True)).fit_transform(X_train)
    assert np.allclose(Z.mean(axis=0), 0, atol=1e-9)
    assert not np.isnan(Z).any()
