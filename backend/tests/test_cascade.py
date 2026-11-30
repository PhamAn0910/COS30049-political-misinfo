# Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
# Core Responsibility: Tests for the spread estimate: Ridge model output, risk tiers, and the missing-model error
# Key Interface/Contract: Run with `python -m pytest tests/test_cascade.py` from backend/. Uses the small
#   models/spread_regressor.joblib that is committed to the repo (no DistilBERT needed).

from pathlib import Path

import joblib
import pytest

from app.services.cascade import predict_spread, risk_from_reach
from app.services.inference import ModelNotLoadedError

SPREAD_PATH = Path(__file__).resolve().parents[1] / "models" / "spread_regressor.joblib"


@pytest.fixture(scope="module")
def spread_model():
    if not SPREAD_PATH.exists():
        pytest.skip(f"{SPREAD_PATH} not present; see docs/model-artifacts.md")
    return joblib.load(SPREAD_PATH)


def test_risk_tiers_use_the_saved_cut_points():
    cuts = {"low_below": 7.0, "high_from": 9.5}
    assert risk_from_reach(6.99, cuts) == "Low"
    assert risk_from_reach(7.0, cuts) == "Moderate"
    assert risk_from_reach(9.49, cuts) == "Moderate"
    assert risk_from_reach(9.5, cuts) == "High"


def test_reach_is_pheme_scale_and_grows_with_followers(spread_model):
    small = predict_spread(10, False, spread_model)
    big = predict_spread(1_000_000, False, spread_model)
    # PHEME threads are small: the model predicts a few to a few dozen users, not thousands.
    assert 0 <= small["predicted_reach"] <= big["predicted_reach"] < 100
    assert small["risk_level"] == "Low"
    assert big["risk_level"] == "High"


def test_verified_author_never_lowers_reach(spread_model):
    plain = predict_spread(5000, False, spread_model)
    verified = predict_spread(5000, True, spread_model)
    assert verified["predicted_reach"] >= plain["predicted_reach"]


def test_missing_followers_uses_the_default(spread_model):
    assert predict_spread(None, None, spread_model) == predict_spread(1000, False, spread_model)


def test_missing_model_raises():
    with pytest.raises(ModelNotLoadedError):
        predict_spread(1000, False, None)
