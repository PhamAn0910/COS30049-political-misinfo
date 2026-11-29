# Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
# Core Responsibility: Tests that the analytics endpoints return the REAL Assignment 2 numbers, not placeholders
# Key Interface/Contract: Run with `python -m pytest tests/test_analytics.py` from backend/

import torch  # first: see the libomp note in app/services/inference.py  # noqa: F401
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services import analytics


@pytest.fixture(scope="module")
def client():
    # No `with` block: the models are not needed for these endpoints, so the server does not load them.
    return TestClient(app)


# ---------- service layer ----------

def test_metrics_match_report():
    m = analytics.get_model_metrics()
    assert m["macro_f1"] == pytest.approx(0.8675)
    assert m["baseline_comparison"]["tfidf_logreg_macro_f1"] == pytest.approx(0.8241)
    assert m["confusion_matrix"] == {
        "true_positive": 87, "false_positive": 17, "true_negative": 813, "false_negative": 36,
    }
    assert len(m["per_event"]) == 4


def test_cascade_stats_are_computed_not_hardcoded():
    s = analytics.get_cascade_stats()
    assert s["total_cascades"] == 6425
    assert sum(s["category_distribution"].values()) == s["total_cascades"]


def test_network_filter_keeps_only_matching_edges():
    full = analytics.get_network()
    community = full["nodes"][0]["community"]
    sub = analytics.get_network(community)
    ids = {n["id"] for n in sub["nodes"]}
    assert ids and all(n["community"] == community for n in sub["nodes"])
    assert all(e["source"] in ids and e["target"] in ids for e in sub["edges"])


# ---------- HTTP layer ----------

def test_get_metrics_200(client):
    res = client.get("/api/metrics")
    assert res.status_code == 200
    assert res.json()["macro_f1"] == pytest.approx(0.8675)


def test_get_stats_200(client):
    assert client.get("/api/cascades/stats").status_code == 200


def test_get_network_200_and_filter(client):
    full = client.get("/api/cascades/network").json()
    assert len(full["nodes"]) == 224
    community = full["nodes"][0]["community"]
    res = client.get("/api/cascades/network", params={"community": community})
    assert res.status_code == 200
    assert all(n["community"] == community for n in res.json()["nodes"])


def test_network_unknown_community_is_404(client):
    assert client.get("/api/cascades/network", params={"community": 99999}).status_code == 404


def test_network_negative_community_is_422(client):
    assert client.get("/api/cascades/network", params={"community": -1}).status_code == 422


def test_communities_endpoints(client):
    top = client.get("/api/cascades/communities")
    assert top.status_code == 200 and len(top.json()) == 5
    summary = client.get("/api/cascades/communities/summary").json()
    assert summary["communities"] == 143
