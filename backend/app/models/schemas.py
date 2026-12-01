# Role/Owner: Member 1 (Full-Stack & Integration Lead); analytics models added by Member 3
# Core Responsibility: Request and response validation contracts for REST API endpoints
# Key Interface/Contract: Consumed by routes/predict.py, routes/metrics.py, and routes/cascades.py

from typing import Dict, List, Optional
from pydantic import BaseModel, Field


class PredictRequest(BaseModel):
    text: str = Field(..., min_length=5, max_length=5000, description="Claim or tweet text to analyze (5 to 5000 characters)")
    user_followers: Optional[int] = Field(default=1000, ge=0, description="Follower count for cascade estimation")
    user_verified: Optional[bool] = Field(default=False, description="Verification status of the author")


class BaselinePrediction(BaseModel):
    model: str = Field(..., description="Name of the comparison model")
    label: str = Field(..., description="Baseline outcome: 'factual' or 'misinformation'")
    confidence: float = Field(..., ge=0.0, le=1.0, description="Probability of the predicted label")
    scores: Dict[str, float] = Field(default_factory=dict, description="Class probabilities")


class PredictResponse(BaseModel):
    veracity_label: str = Field(..., description="Classification outcome: 'factual' or 'misinformation'")
    veracity_score: float = Field(..., ge=0.0, le=1.0, description="Primary model prediction confidence score")
    spread_risk: str = Field(..., description="Estimated spread risk: 'High', 'Moderate', or 'Low'")
    expected_reach: int = Field(..., ge=0, description="Predicted cascade user reach")
    confidence_breakdown: Dict[str, float] = Field(default_factory=dict, description="Class probabilities")
    preprocessed_text: Optional[str] = Field(default=None, description="Normalized input text after pipeline")
    baseline_prediction: Optional[BaselinePrediction] = Field(
        default=None,
        description="TF-IDF + Logistic Regression result for the same cleaned text; null if the baseline is not loaded",
    )


# ---------- Prediction history (GET / DELETE /api/predict/history) ----------

class HistoryEntry(BaseModel):
    id: int = Field(..., description="Increasing number; never reused, even after the history is cleared")
    created_at: str = Field(..., description="When the claim was checked (UTC, ISO 8601)")
    text: str = Field(..., description="The claim as the user typed it")
    veracity_label: str
    veracity_score: float = Field(..., ge=0.0, le=1.0)
    spread_risk: str
    expected_reach: int = Field(..., ge=0)
    user_followers: Optional[int] = None
    user_verified: Optional[bool] = None
    baseline_label: Optional[str] = Field(default=None, description="TF-IDF verdict; null if the baseline is not loaded")


class HistoryResponse(BaseModel):
    items: List[HistoryEntry] = Field(..., description="Newest first")
    total: int = Field(..., description="Entries stored on the server (may be more than `items` when `limit` is used)")
    capacity: int = Field(..., description="The oldest entry is dropped once the store holds this many")


class HistoryClearResponse(BaseModel):
    status: str
    cleared: int = Field(..., description="How many entries were removed")


# ---------- Model metrics (GET /api/metrics) ----------

class BaselineMetrics(BaseModel):
    accuracy: float
    precision: float
    recall: float
    macro_f1: float
    roc_auc: float


class EventMetrics(BaseModel):
    event: str = Field(..., description="PHEME news event held out of training")
    threads: int
    distilbert_macro_f1: float
    tfidf_macro_f1: float


class MetricsResponse(BaseModel):
    accuracy: float
    precision: float
    recall: float
    macro_f1: float
    roc_auc: Optional[float] = None  # None if reports/distilbert_roc_auc.json is not in the repo
    confusion_matrix: Dict[str, int]
    baseline_comparison: Dict[str, float]
    tfidf: BaselineMetrics
    per_event: List[EventMetrics]


# ---------- Cascades and communities (GET /api/cascades/...) ----------

class CascadeStatsResponse(BaseModel):
    total_cascades: int
    avg_depth: float
    avg_virality: float
    category_distribution: Dict[str, int]


class NetworkNode(BaseModel):
    id: str
    label: str
    community: int
    veracity: str


class NetworkEdge(BaseModel):
    source: str
    target: str
    weight: float


class CascadeNetworkResponse(BaseModel):
    nodes: List[NetworkNode]
    edges: List[NetworkEdge]


class CommunityStat(BaseModel):
    community: int
    users: int
    participations: int
    false_share: float = Field(..., ge=0.0, le=1.0, description="Share of participations in false rumours")
    top_event: str
    event_purity: float
    verified_share: float
    median_followers: float


class CommunitySummaryResponse(BaseModel):
    communities: int
    modularity: float
    false_share_overall: float
