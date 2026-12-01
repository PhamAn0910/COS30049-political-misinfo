# Role/Owner: Member 1 (Full-Stack & Integration Lead); prediction history added by Member 2
# Core Responsibility: Endpoint handlers for claim verification, spread risk prediction, and prediction history
# Key Interface/Contract: POST /predict, GET /predict/history, DELETE /predict/history implementing the schemas in models/schemas.py

from fastapi import APIRouter, HTTPException, Query, Request
from app.models.schemas import HistoryClearResponse, HistoryResponse, PredictRequest, PredictResponse
from app.services.preprocessor import preprocess_political_text
from app.services.inference import ModelNotLoadedError, predict_baseline, predict_claim
from app.services.cascade import predict_spread
from app.services.history import prediction_history

router = APIRouter(tags=["Prediction"])


@router.post("/predict", response_model=PredictResponse)
async def predict(request: Request, body: PredictRequest):
    """
    Classify a political claim as Factual or Misinformation and estimate spread risk.
    Every successful check is also added to the prediction history.
    """
    # The schema counts raw characters; padding with spaces must not get a too-short claim through.
    if len(body.text.strip()) < 5:
        raise HTTPException(status_code=400, detail="Text must be at least 5 characters long.")

    if len(body.text) > 5000:
        raise HTTPException(status_code=400, detail="Text exceeds 5000 character limit.")

    cleaned = preprocess_political_text(body.text)
    models = getattr(request.app.state, "models", {})

    try:
        veracity_result = predict_claim(
            cleaned,
            models.get("distilbert"),
            models.get("tokenizer"),
        )
        spread_result = predict_spread(
            user_followers=body.user_followers,
            user_verified=body.user_verified,
            model=models.get("spread_regressor"),
        )
    except ModelNotLoadedError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    response = PredictResponse(
        veracity_label=veracity_result.get("label", "factual"),
        veracity_score=veracity_result.get("confidence", 0.5),
        spread_risk=spread_result.get("risk_level", "Low"),
        expected_reach=spread_result.get("predicted_reach", 0),
        confidence_breakdown=veracity_result.get("scores", {}),
        preprocessed_text=cleaned,
        baseline_prediction=predict_baseline(cleaned, models.get("tfidf_baseline")),
    )

    prediction_history.add({
        "text": body.text,
        "veracity_label": response.veracity_label,
        "veracity_score": response.veracity_score,
        "spread_risk": response.spread_risk,
        "expected_reach": response.expected_reach,
        "user_followers": body.user_followers,
        "user_verified": body.user_verified,
        "baseline_label": response.baseline_prediction.label if response.baseline_prediction else None,
    })
    return response


@router.get("/predict/history", response_model=HistoryResponse)
async def get_prediction_history(
    limit: int = Query(default=50, ge=1, le=200, description="How many of the newest entries to return"),
):
    """
    Return the most recent claim checks, newest first.
    The history is kept in server memory: it is shared by all clients and empties when the server restarts.
    """
    return HistoryResponse(
        items=prediction_history.items(limit),
        total=len(prediction_history),
        capacity=prediction_history.capacity,
    )


@router.delete("/predict/history", response_model=HistoryClearResponse)
async def clear_prediction_history():
    """
    Delete every stored claim check and report how many were removed.
    """
    return HistoryClearResponse(status="success", cleared=prediction_history.clear())
