import numpy as np

from training.evaluation import compute_metrics, expected_calibration_error, optimize_threshold


def test_compute_metrics_confusion_counts():
    y = np.array([1, 1, 0, 0, 1, 0])
    p = np.array([0.9, 0.4, 0.2, 0.6, 0.7, 0.1])
    m = compute_metrics(y, p, 0.5)
    assert (m["tp"], m["fn"], m["fp"], m["tn"]) == (2, 1, 1, 2)
    assert m["recall"] == 2 / 3 and m["specificity"] == 2 / 3 and m["precision"] == 2 / 3


def test_ece_zero_for_perfectly_calibrated_bins():
    y = np.array([0] * 9 + [1] * 1 + [1] * 9 + [0] * 1)
    p = np.array([0.1] * 10 + [0.9] * 10)
    assert expected_calibration_error(y, p, 10) < 1e-12


def test_min_recall_threshold_meets_floor():
    rng = np.random.default_rng(0)
    y = rng.integers(0, 2, 400)
    p = np.clip(y * 0.3 + rng.random(400) * 0.7, 0, 1)
    th = optimize_threshold(y, p, objective="min_recall", target_recall=0.85)
    pred = (p >= th["threshold"]).astype(int)
    assert pred[y == 1].mean() >= 0.85
