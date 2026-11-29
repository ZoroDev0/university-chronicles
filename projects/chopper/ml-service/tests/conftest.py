import pytest
from fastapi.testclient import TestClient

from training.config import load_config


@pytest.fixture(scope="session")
def cfg():
    return load_config()


@pytest.fixture(scope="session")
def client():
    from app.main import app

    with TestClient(app) as c:
        yield c


@pytest.fixture
def patient():
    return {"Pregnancies": 2, "Glucose": 138, "BloodPressure": 62, "SkinThickness": 35, "Insulin": 0,
            "BMI": 33.6, "DiabetesPedigreeFunction": 0.127, "Age": 47}
