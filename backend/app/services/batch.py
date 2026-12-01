# Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
# Core Responsibility: Validate and score many claims at once, sharing the preprocessing and spread logic of POST /api/predict
# Key Interface/Contract: `predict_batch(items, model, tokenizer, spread_model)` consumed by routes/batch.py;
#   raises ModelNotLoadedError when the veracity model or the spread model is missing

import re
from typing import Any, List, Optional, Tuple

# torch first: see the libomp note in app/services/inference.py
import torch

from app.config import settings
from app.models.batch_schemas import BatchItem, BatchRowResult
from app.services.cascade import predict_spread
from app.services.inference import ARTIFACTS_DOC, LABELS, ModelNotLoadedError
from app.services.preprocessor import preprocess_political_text

MODEL_CHUNK = 32          # texts sent through DistilBERT together (padding makes this much faster than one by one)
DEFAULT_FOLLOWERS = 1000  # same default as PredictRequest.user_followers


# The preprocessor masks links as [URL] and handles as @USER (see mask_entities in preprocessor.py), so a text made
# only of links and handles is not empty after cleaning, but it still holds nothing the model can judge.
_MASKS = re.compile(r"\[URL\]|@USER")


def _has_content(cleaned: str) -> bool:
    """True when at least one letter or digit is left once the masks are ignored."""
    return re.search(r"[^\W_]", _MASKS.sub("", cleaned)) is not None


def _row_problem(item: BatchItem) -> Optional[str]:
    """Return a human-readable reason when the row cannot be analysed, else None."""
    if not item.text or not item.text.strip():
        return "Text is empty."
    if len(item.text) > settings.max_text_length:
        return f"Text is longer than {settings.max_text_length} characters."
    if item.user_followers is not None and item.user_followers < 0:
        return "Followers must be 0 or more."
    return None


def _labels(model: Any) -> dict:
    """Class names from the model config when they match the project labels, else the 0/1 convention."""
    id2label = {int(k): v for k, v in (getattr(model.config, "id2label", None) or {}).items()}
    return id2label if set(id2label.values()) == set(LABELS.values()) else LABELS


def predict_batch(items: List[BatchItem], model: Any, tokenizer: Any, spread_model: Any) -> List[BatchRowResult]:
    """Analyse every item and return one result per item, in the same order as the input."""
    if model is None or tokenizer is None:
        raise ModelNotLoadedError(f"Veracity model is not loaded. See {ARTIFACTS_DOC}.")
    if not spread_model:
        raise ModelNotLoadedError(f"Spread model (spread_regressor.joblib) is not loaded. See {ARTIFACTS_DOC}.")

    labels = _labels(model)
    results: List[Optional[BatchRowResult]] = [None] * len(items)
    ready: List[Tuple[int, BatchItem, str]] = []  # (position, item, cleaned text) of rows that passed validation

    # 1) Validate and clean. Bad rows get their own error and do not stop the others.
    for pos, item in enumerate(items):
        problem = _row_problem(item)
        cleaned = preprocess_political_text(item.text) if problem is None else ""
        if problem is None and not _has_content(cleaned):
            problem = "Nothing to analyse: the text has only links, mentions or symbols."
        if problem is not None:
            results[pos] = BatchRowResult(row=item.row, status="error", error=problem)
        else:
            ready.append((pos, item, cleaned))

    # 2) Score the valid rows in chunks.
    for start in range(0, len(ready), MODEL_CHUNK):
        chunk = ready[start:start + MODEL_CHUNK]
        encoded = tokenizer(
            [cleaned for _, _, cleaned in chunk],
            truncation=True,
            max_length=settings.token_max_length,
            padding=True,
            return_tensors="pt",
        )
        with torch.inference_mode():
            probabilities = torch.softmax(model(**encoded).logits, dim=-1).tolist()

        for (pos, item, _), probs in zip(chunk, probabilities):
            best = max(range(len(probs)), key=probs.__getitem__)
            spread = predict_spread(
                user_followers=item.user_followers if item.user_followers is not None else DEFAULT_FOLLOWERS,
                user_verified=bool(item.user_verified),
                model=spread_model,
            )
            results[pos] = BatchRowResult(
                row=item.row,
                status="ok",
                veracity_label=labels[best],
                veracity_score=round(probs[best], 4),
                spread_risk=spread.get("risk_level", "Low"),
                expected_reach=int(spread.get("predicted_reach", 0)),
            )

    return [r for r in results if r is not None]
