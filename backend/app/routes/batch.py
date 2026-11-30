# Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
# Core Responsibility: Endpoint handler for scoring many claims in one request (the CSV batch feature)
# Key Interface/Contract: POST /predict/batch implementing BatchRequest/BatchResponse (see models/batch_schemas.py)

import time

from fastapi import APIRouter, HTTPException, Request

from app.models.batch_schemas import BatchRequest, BatchResponse
from app.services.batch import predict_batch
from app.services.inference import ModelNotLoadedError

router = APIRouter(tags=["Prediction"])


# A plain `def` (not `async def`): FastAPI then runs it in a worker thread, so scoring up to 100 texts
# does not freeze the other endpoints while it works.
@router.post("/predict/batch", response_model=BatchResponse)
def predict_claims_batch(request: Request, body: BatchRequest):
    """
    Classify up to 100 claims in one call.
    Invalid rows (empty or too long text, negative followers) come back with status 'error' and a reason,
    while the valid rows are still analysed. Results keep the order of the request.
    """
    started = time.perf_counter()
    models = getattr(request.app.state, "models", {})

    try:
        rows = predict_batch(
            body.items,
            models.get("distilbert"),
            models.get("tokenizer"),
            models.get("spread_regressor"),
        )
    except ModelNotLoadedError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    failed = sum(1 for r in rows if r.status == "error")
    return BatchResponse(
        results=rows,
        processed=len(rows) - failed,
        failed=failed,
        elapsed_ms=int((time.perf_counter() - started) * 1000),
    )
