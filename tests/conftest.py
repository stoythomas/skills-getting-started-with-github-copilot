import pytest
from fastapi.testclient import TestClient
from src.app import app

@pytest.fixture
def client():
    return TestClient(app)

@pytest.fixture
def sample_activity():
    return {
        "description": "Test Activity Description",
        "schedule": "Test Schedule",
        "max_participants": 10,
        "participants": []
    }