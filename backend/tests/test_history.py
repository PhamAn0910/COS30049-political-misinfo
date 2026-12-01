# Role/Owner: Member 2 (ML & Data Engineering Lead)
# Core Responsibility: Tests for the prediction history store and GET / DELETE /api/predict/history
# Key Interface/Contract: Run with `python -m pytest tests/test_history.py` from backend/. Only the last test needs the real model.

import torch  # first: see the libomp note in app/services/inference.py  # noqa: F401
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services import inference
from app.services.history import PredictionHistory, prediction_history
from app.services.inference import resolve_model_path

REAL_MODEL_PATH = resolve_model_path()
requires_real_model = pytest.mark.skipif(
    not (REAL_MODEL_PATH.exists() and (REAL_MODEL_PATH.parent / inference.TOKENIZER_DIR_NAME).is_dir()),
    reason=f"{REAL_MODEL_PATH} not present; see docs/model-artifacts.md",
)


def entry(text="claim text", label="factual"):
    return {
        "text": text,
        "veracity_label": label,
        "veracity_score": 0.9,
        "spread_risk": "Low",
        "expected_reach": 3,
        "user_followers": 1000,
        "user_verified": False,
        "baseline_label": "factual",
    }


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


@pytest.fixture(autouse=True)
def empty_history():
    prediction_history.clear()
    yield
    prediction_history.clear()


# ---------- the store itself ----------

def test_items_are_newest_first_with_increasing_ids():
    store = PredictionHistory()
    first = store.add(entry("one"))
    second = store.add(entry("two"))
    assert second["id"] == first["id"] + 1
    assert [e["text"] for e in store.items()] == ["two", "one"]
    assert first["created_at"].endswith("+00:00")


def test_limit_returns_only_the_newest():
    store = PredictionHistory()
    for i in range(5):
        store.add(entry(f"claim {i}"))
    assert [e["text"] for e in store.items(2)] == ["claim 4", "claim 3"]


def test_capacity_drops_the_oldest():
    store = PredictionHistory(capacity=3)
    for i in range(5):
        store.add(entry(f"claim {i}"))
    assert len(store) == 3
    assert [e["text"] for e in store.items()] == ["claim 4", "claim 3", "claim 2"]


def test_clear_reports_count_and_ids_are_not_reused():
    store = PredictionHistory()
    store.add(entry())
    last = store.add(entry())
    assert store.clear() == 2
    assert len(store) == 0 and store.items() == []
    assert store.add(entry())["id"] == last["id"] + 1


def test_returned_entries_are_copies():
    store = PredictionHistory()
    store.add(entry("original"))
    store.items()[0]["text"] = "changed"
    assert store.items()[0]["text"] == "original"


# ---------- the endpoints (no model needed) ----------

def test_get_history_starts_empty(client):
    res = client.get("/api/predict/history")
    assert res.status_code == 200
    assert res.json() == {"items": [], "total": 0, "capacity": prediction_history.capacity}


def test_get_history_returns_stored_entries_and_respects_limit(client):
    for i in range(3):
        prediction_history.add(entry(f"claim {i}", label="misinformation" if i % 2 else "factual"))
    body = client.get("/api/predict/history", params={"limit": 2}).json()
    assert body["total"] == 3
    assert [e["text"] for e in body["items"]] == ["claim 2", "claim 1"]
    assert body["items"][1]["veracity_label"] == "misinformation"


@pytest.mark.parametrize("limit", [0, 201, "abc"])
def test_get_history_rejects_bad_limit(client, limit):
    assert client.get("/api/predict/history", params={"limit": limit}).status_code == 422


def test_delete_history_really_removes_entries(client):
    prediction_history.add(entry())
    prediction_history.add(entry())
    res = client.delete("/api/predict/history")
    assert res.status_code == 200
    assert res.json() == {"status": "success", "cleared": 2}
    assert client.get("/api/predict/history").json()["total"] == 0
    assert client.delete("/api/predict/history").json()["cleared"] == 0


def test_rejected_claim_is_not_stored(client):
    assert client.post("/api/predict", json={"text": "     ok     "}).status_code == 400
    assert client.get("/api/predict/history").json()["total"] == 0


# ---------- POST /api/predict adds to the history (needs the real model) ----------

@requires_real_model
def test_successful_prediction_is_added_to_history(client):
    text = "The city council will meet on Tuesday at 6 pm to discuss the new budget."
    res = client.post("/api/predict", json={"text": text, "user_followers": 5400, "user_verified": True})
    assert res.status_code == 200
    body = res.json()

    items = client.get("/api/predict/history").json()["items"]
    assert len(items) == 1
    stored = items[0]
    assert stored["text"] == text
    assert stored["veracity_label"] == body["veracity_label"]
    assert stored["veracity_score"] == pytest.approx(body["veracity_score"])
    assert stored["spread_risk"] == body["spread_risk"]
    assert stored["user_followers"] == 5400 and stored["user_verified"] is True
