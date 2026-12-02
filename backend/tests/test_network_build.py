# Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
# Core Responsibility: Tests for POST /api/network/build: communities, merged links, stable output, readable 422s
# Key Interface/Contract: Run with `python -m pytest tests/test_network_build.py` from backend/. Does not need the model.

import torch  # first: see the libomp note in app/services/inference.py  # noqa: F401
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.models.network_schemas import MAX_EDGES, MAX_USERS

URL = "/api/network/build"


@pytest.fixture(scope="module")
def client():
    # No `with` block: this endpoint does not use the models, so the server does not load them.
    return TestClient(app)


def users(*ids, veracity="factual"):
    return [{"id": i, "veracity": veracity} for i in ids]


def link(a, b, weight=1):
    return {"source": a, "target": b, "weight": weight}


def two_triangles():
    """Two tight groups (a1-a3, b1-b3) joined by one weak link: Louvain must split them in two."""
    edges = [link("a1", "a2"), link("a2", "a3"), link("a1", "a3"),
             link("b1", "b2"), link("b2", "b3"), link("b1", "b3"),
             link("a3", "b1")]
    return {"users": users("a1", "a2", "a3", "b1", "b2", "b3"), "edges": edges}


# ---------- behaviour ----------

def test_two_groups_become_two_communities(client):
    res = client.post(URL, json=two_triangles())
    assert res.status_code == 200
    body = res.json()
    community = {n["id"]: n["community"] for n in body["nodes"]}
    assert body["communities"] == 2
    assert community["a1"] == community["a2"] == community["a3"]
    assert community["b1"] == community["b2"] == community["b3"]
    assert community["a1"] != community["b1"]
    assert 0.3 < body["modularity"] < 0.5   # Q of this split is 5/14 = 0.357


def test_node_fields_and_degree(client):
    body = client.post(URL, json=two_triangles()).json()
    a3 = next(n for n in body["nodes"] if n["id"] == "a3")
    assert a3 == {"id": "a3", "label": "a3", "community": a3["community"], "veracity": "factual", "degree": 3}
    assert [n["id"] for n in body["nodes"]] == ["a1", "a2", "a3", "b1", "b2", "b3"]   # request order kept


def test_replies_both_ways_add_up_to_one_link(client):
    body = client.post(URL, json={"users": users("x", "y"), "edges": [link("x", "y", 2), link("y", "x", 3)]}).json()
    assert body["edges"] == [{"source": "x", "target": "y", "weight": 5.0}]
    assert {n["degree"] for n in body["nodes"]} == {1}


def test_same_input_same_output(client):
    first = client.post(URL, json=two_triangles()).json()
    assert all(client.post(URL, json=two_triangles()).json() == first for _ in range(3))


def test_users_without_links(client):
    body = client.post(URL, json={"users": users("solo", veracity="misinformation")}).json()
    assert body == {
        "nodes": [{"id": "solo", "label": "solo", "community": 0, "veracity": "misinformation", "degree": 0}],
        "edges": [],
        "communities": 1,
        "modularity": 0.0,
    }


# ---------- validation: every rejection is a 422 whose message says what is wrong ----------

def detail(res):
    assert res.status_code == 422, res.text
    return " ".join(str(e["msg"]) for e in res.json()["detail"])


def test_link_to_unknown_user(client):
    msg = detail(client.post(URL, json={"users": users("a"), "edges": [link("a", "ghost")]}))
    assert "edges[0]" in msg and "'ghost' is not in the users list" in msg


def test_self_link(client):
    msg = detail(client.post(URL, json={"users": users("a", "b"), "edges": [link("a", "b"), link("b", "b")]}))
    assert "edges[1]" in msg and "linked to itself" in msg


def test_duplicate_user(client):
    msg = detail(client.post(URL, json={"users": users("a", "b", "a")}))
    assert "users[2]" in msg and "more than once" in msg


@pytest.mark.parametrize("bad_id", ["", "has space", "x" * 65, "semi;colon"])
def test_malformed_user_id(client, bad_id):
    res = client.post(URL, json={"users": [{"id": bad_id, "veracity": "factual"}]})
    assert res.status_code == 422


def test_unknown_veracity(client):
    assert client.post(URL, json={"users": [{"id": "a", "veracity": "maybe"}]}).status_code == 422


@pytest.mark.parametrize("weight", [0, -1])
def test_weight_must_be_positive(client, weight):
    res = client.post(URL, json={"users": users("a", "b"), "edges": [link("a", "b", weight)]})
    assert res.status_code == 422


def test_empty_users(client):
    assert client.post(URL, json={"users": []}).status_code == 422


def test_size_limits(client):
    too_many_users = [{"id": f"u{i}", "veracity": "factual"} for i in range(MAX_USERS + 1)]
    assert client.post(URL, json={"users": too_many_users}).status_code == 422
    many = users(*[f"u{i}" for i in range(100)])
    too_many_edges = [link(f"u{i % 100}", f"u{(i + 1) % 100}") for i in range(MAX_EDGES + 1)]
    assert client.post(URL, json={"users": many, "edges": too_many_edges}).status_code == 422
