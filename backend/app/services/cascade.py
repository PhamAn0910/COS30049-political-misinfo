# Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
# Core Responsibility: Information cascade reach estimation and virality risk regression
# Key Interface/Contract: `predict_spread(user_followers, user_verified, model)` consumed by routes/predict.py
#   and services/batch.py; `model` is the dict saved in models/spread_regressor.joblib (notebook 07).
#   Raises ModelNotLoadedError when that artifact is missing.

import math
from typing import Any, Dict, Optional

import pandas as pd

from app.services.inference import ARTIFACTS_DOC, ModelNotLoadedError

DEFAULT_FOLLOWERS = 1000  # same default as PredictRequest.user_followers


def risk_from_reach(reach: float, cut_points: Dict[str, float]) -> str:
    """Low below the lower cut point, High from the upper one, Moderate in between (tertiles of training reach)."""
    if reach < cut_points["low_below"]:
        return "Low"
    if reach >= cut_points["high_from"]:
        return "High"
    return "Moderate"


def predict_spread(
    user_followers: Optional[int] = DEFAULT_FOLLOWERS,
    user_verified: Optional[bool] = False,
    model: Any = None,
) -> Dict[str, Any]:
    """
    Estimate how many users a brand-new claim will draw into its cascade, from the author's profile only.

    Uses the author-only Ridge model from Assignment 2, trained on PHEME cascades with the target
    log1p(unique users in the finished cascade). The reach is therefore expm1 of the prediction, and it is
    small (a few to a few dozen users) because PHEME conversations are small. Risk tiers use the cut points
    saved with the model, so Low / Moderate / High each cover about a third of the training cascades.
    """
    if not model:
        raise ModelNotLoadedError(f"Spread model (spread_regressor.joblib) is not loaded. See {ARTIFACTS_DOC}.")

    followers = user_followers if user_followers is not None else DEFAULT_FOLLOWERS
    row = pd.DataFrame(
        [[followers, int(bool(user_verified))]],
        columns=model["features_author_only"],  # ['author_followers', 'author_verified']
    )
    reach = max(0.0, math.expm1(float(model["model_author_only"].predict(row)[0])))

    return {
        "risk_level": risk_from_reach(reach, model["risk_cut_points_users"]["new_claim"]),
        "predicted_reach": int(round(reach)),
    }
