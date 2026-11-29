# Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
# Core Responsibility: Tests for POST /api/predict/batch: happy path, per-row errors, size limits, agreement with /api/predict
# Key Interface/Contract: Run with `python -m pytest tests/test_batch.py` from backend/. Needs the real model, like tests/test_inference.py.

import torch  # first: see the libomp note in app/services/inference.py  # noqa: F401
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services import inference
from app.services.inference import resolve_model_path

REAL_MODEL_PATH = resolve_model_path()
requires_real_model = pytest.mark.skipif(
    not (REAL_MODEL_PATH.exists() and (REAL_MODEL_PATH.parent / inference.TOKENIZER_DIR_NAME).is_dir()),
    reason=f"{REAL_MODEL_PATH} not present; see docs/model-artifacts.md",
)

MISINFO = (
    "BREAKING: Leaked documents confirm election officials destroyed 50,000 valid ballots overnight in swing state. "
    "#StopTheSteal #ElectionFraud SHARE NOW!!!"
)
PLAIN = "The city council will meet on Tuesday at 6 pm to discuss the new budget."


@pytest.fixture(scope="module")
def client():
    # `with` runs the startup code, which loads the models.
    with TestClient(app) as c:
        yield c


def row(n, text, **extra):
    return {"row": n, "text": text, **extra}


# ---------- request validation (does not need the model) ----------

def test_empty_items_is_422(client):
    assert client.post("/api/predict/batch", json={"items": []}).status_code == 422


def test_too_many_items_is_422(client):
    items = [row(i + 1, PLAIN) for i in range(101)]
    assert client.post("/api/predict/batch", json={"items": items}).status_code == 422


def test_missing_items_is_422(client):
    assert client.post("/api/predict/batch", json={}).status_code == 422


# ---------- behaviour (needs the real model) ----------

@requires_real_model
def test_happy_path_keeps_order_and_row_numbers(client):
    res = client.post("/api/predict/batch", json={"items": [row(7, MISINFO), row(3, PLAIN)]})
    assert res.status_code == 200
    body = res.json()
    assert body["processed"] == 2 and body["failed"] == 0
    assert [r["row"] for r in body["results"]] == [7, 3]
    for r in body["results"]:
        assert r["status"] == "ok"
        assert r["veracity_label"] in {"factual", "misinformation"}
        assert 0.0 <= r["veracity_score"] <= 1.0
        assert r["spread_risk"] in {"High", "Moderate", "Low"}


@requires_real_model
def test_bad_rows_fail_alone(client):
    items = [
        row(1, PLAIN),
        row(2, "   "),                              # empty
        row(3, "x" * 5001),                         # too long
        row(4, PLAIN, user_followers=-5),           # negative followers
        row(5, "https://example.com/a @someone"),   # nothing left after cleaning
        row(6, PLAIN, user_followers=250, user_verified=True),
    ]
    body = client.post("/api/predict/batch", json={"items": items}).json()
    status = {r["row"]: r["status"] for r in body["results"]}
    assert status == {1: "ok", 2: "error", 3: "error", 4: "error", 5: "error", 6: "ok"}
    assert body["processed"] == 2 and body["failed"] == 4
    assert all(r["error"] for r in body["results"] if r["status"] == "error")


@requires_real_model
def test_batch_agrees_with_single_prediction(client):
    single = client.post("/api/predict", json={"text": MISINFO}).json()
    batch = client.post("/api/predict/batch", json={"items": [row(1, MISINFO)]}).json()["results"][0]
    assert batch["veracity_label"] == single["veracity_label"]
    assert batch["veracity_score"] == pytest.approx(single["veracity_score"], abs=0.02)
