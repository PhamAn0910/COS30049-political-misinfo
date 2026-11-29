# Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
# Core Responsibility: Endpoint handler for model evaluation metrics, confusion matrix, and baseline comparisons
# Key Interface/Contract: GET /metrics returning schemas.MetricsResponse, consumed by the frontend Analytics page

from fastapi import APIRouter, HTTPException

from app.models.schemas import MetricsResponse
from app.services.analytics import DataNotFoundError, get_model_metrics

router = APIRouter(tags=["Metrics"])


@router.get("/metrics", response_model=MetricsResponse)
async def read_model_metrics():
    """
    Return the real test-split metrics from Assignment 2: DistilBERT, the TF-IDF baseline,
    the confusion matrix, and Macro F1 on each held-out news event.
    """
    try:
        return get_model_metrics()
    except DataNotFoundError as exc:
        # 503 = the server is running but the data it needs is missing
        raise HTTPException(status_code=503, detail=str(exc)) from exc
