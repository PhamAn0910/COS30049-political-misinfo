# Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
# Core Responsibility: Request and response validation contracts for batch (CSV) claim prediction
# Key Interface/Contract: Consumed by routes/batch.py and services/batch.py; reuses the same labels as schemas.PredictResponse

from typing import List, Optional
from pydantic import BaseModel, Field

# One request carries at most this many rows. The frontend splits bigger files into several requests.
MAX_BATCH_ITEMS = 100


class BatchItem(BaseModel):
    """One row of the uploaded CSV. Row-level problems are reported per row, not as a failure of the whole request."""
    row: int = Field(..., ge=1, description="Row number in the uploaded file; echoed back so errors can be traced")
    text: str = Field(default="", description="Claim or tweet text (1-5000 characters)")
    user_followers: Optional[int] = Field(default=None, description="Follower count; the server default is used when omitted")
    user_verified: Optional[bool] = Field(default=None, description="Verification status of the author; false when omitted")


class BatchRequest(BaseModel):
    items: List[BatchItem] = Field(..., min_length=1, max_length=MAX_BATCH_ITEMS)


class BatchRowResult(BaseModel):
    row: int
    status: str = Field(..., description="'ok' when the row was analysed, 'error' when it was rejected")
    veracity_label: Optional[str] = Field(default=None, description="'factual' or 'misinformation'")
    veracity_score: Optional[float] = Field(default=None, ge=0.0, le=1.0, description="Confidence in the label")
    spread_risk: Optional[str] = Field(default=None, description="'High', 'Moderate' or 'Low'")
    expected_reach: Optional[int] = Field(default=None, ge=0)
    error: Optional[str] = Field(default=None, description="Why the row was rejected (status 'error' only)")


class BatchResponse(BaseModel):
    results: List[BatchRowResult] = Field(..., description="One entry per request item, in the same order")
    processed: int = Field(..., description="Rows analysed successfully")
    failed: int = Field(..., description="Rows rejected with an error message")
    elapsed_ms: int = Field(..., description="Server time for the whole request")
