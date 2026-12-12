from training.artifacts import MODEL_SPECS


def test_health(client):
    r = client.get("/health")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "UP"
    assert set(body["models_loaded"]) == set(MODEL_SPECS)


def test_predict_default_model_returns_real_prediction(client, patient):
    r = client.post("/api/v1/predict", json={"features": patient})
    assert r.status_code == 200, r.text
    b = r.json()
    assert b["predicted_class"] in (0, 1)
    assert 0.0 <= b["probability"] <= 1.0
    assert b["predicted_class"] == int(b["probability"] >= b["threshold"])
    assert b["model_version"] == "1.0.0"
    assert b["disclaimer"].startswith("Notice: This predictive engine")
    assert b["features_treated_as_missing"] == ["Insulin"]
    ex = b["explanation"]
    assert len(ex["contributions"]) == 8
    total = ex["base_value"] + sum(c["shap_value"] for c in ex["contributions"])
    assert abs(total - ex["explained_output"]) < 1e-4


def test_predict_every_model(client, patient):
    for name in MODEL_SPECS:
        r = client.post("/api/v1/predict", json={"model": name, "features": patient, "top_k": 3})
        assert r.status_code == 200, (name, r.text)
        assert len(r.json()["explanation"]["contributions"]) == 3


def test_higher_glucose_increases_logistic_probability(client, patient):
    low = client.post("/api/v1/predict", json={"model": "logistic_regression", "features": {**patient, "Glucose": 90}}).json()
    high = client.post("/api/v1/predict", json={"model": "logistic_regression", "features": {**patient, "Glucose": 190}}).json()
    assert high["probability"] > low["probability"]


def test_invalid_inputs_rejected(client, patient):
    assert client.post("/api/v1/predict", json={"features": {**patient, "Glucose": 999}}).status_code == 422
    assert client.post("/api/v1/predict", json={"features": {**patient, "Age": 5}}).status_code == 422
    assert client.post("/api/v1/predict", json={"features": {k: v for k, v in patient.items() if k != "BMI"}}).status_code == 422
    assert client.post("/api/v1/predict", json={"features": {**patient, "Glucose": "high"}}).status_code == 422
    assert client.post("/api/v1/predict", json={"features": {**patient, "extra": 1}}).status_code == 422


def test_unknown_model_and_path_injection_rejected(client, patient):
    assert client.post("/api/v1/predict", json={"model": "../../etc/passwd", "features": patient}).status_code == 422
    assert client.get("/api/v1/models/not_a_model/metrics").status_code == 422


def test_batch(client, patient):
    r = client.post("/api/v1/predict/batch", json={"records": [patient, {**patient, "Glucose": 85}], "include_explanations": True})
    assert r.status_code == 200
    b = r.json()
    assert b["count"] == 2 and b["results"][0]["explanation"] is not None


def test_models_metrics_compare_explain_dataset_experiments(client):
    m = client.get("/api/v1/models").json()
    assert m["default_model"] in MODEL_SPECS and len(m["models"]) == 6
    met = client.get("/api/v1/models/random_forest/metrics").json()
    assert "test" in met and "cv" in met
    cmp = client.get("/api/v1/models/compare").json()
    assert cmp["selection"]["selected_model"] == m["default_model"]
    ex = client.get("/api/v1/explain/xgboost").json()
    assert ex["shap"]["global_importance"] and ex["graphs"]
    assert client.get("/api/v1/dataset/summary").json()["rows"] == 768
    gr = client.get("/api/v1/dataset/graphs").json()
    assert len(gr["mandatory"]) == 12
    img = client.get(gr["mandatory"][0]["url"])
    assert img.status_code == 200 and img.headers["content-type"] == "image/png"
    assert all(e["available"] for e in client.get("/api/v1/experiments").json()["experiments"])
    assert client.get("/api/v1/experiments/robustness").status_code == 200
    assert client.get("/api/v1/experiments/nope").status_code == 404
