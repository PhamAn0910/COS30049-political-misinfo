# API reference

The FastAPI backend serves every endpoint under `/api`. During development the React app calls `/api/...` on its own
port (5173) and Vite forwards the request to `http://127.0.0.1:8000`. Interactive docs generated from the same code are
at http://localhost:8000/docs while the server runs.

All request and response bodies are JSON. Examples below are real responses from the running server, shortened where
marked with `...`.

| Method | Path | Purpose |
|---|---|---|
| GET | [`/api/health`](#get-apihealth) | Is the server up? |
| POST | [`/api/predict`](#post-apipredict) | Classify one claim and estimate its spread |
| GET | [`/api/predict/history`](#get-apipredicthistory) | Recent claim checks, newest first |
| DELETE | [`/api/predict/history`](#delete-apipredicthistory) | Delete all recent claim checks |
| POST | [`/api/predict/batch`](#post-apipredictbatch) | Classify up to 100 claims in one request |
| GET | [`/api/metrics`](#get-apimetrics) | Test-set scores of DistilBERT and the TF-IDF baseline |
| GET | [`/api/cascades/stats`](#get-apicascadesstats) | Summary of the PHEME reply cascades |
| GET | [`/api/cascades/network`](#get-apicascadesnetwork) | User interaction graph sample |
| GET | [`/api/cascades/communities`](#get-apicascadescommunities) | Louvain communities with the most false-rumour activity |
| GET | [`/api/cascades/communities/summary`](#get-apicascadescommunitiessummary) | Headline Louvain numbers |

## Errors

| Status | When | Body |
|---|---|---|
| 400 | `/predict`: the claim is shorter than 5 characters after trimming spaces, or longer than 5000 | `{"detail": "Text must be at least 5 characters long."}` |
| 404 | `/cascades/network?community=N` with a community that is not in the sample | `{"detail": "Community 999 not found in the network sample."}` |
| 422 | The body or a query parameter does not match the schema (missing field, wrong type, out of range) | `{"detail": [{"loc": ["body", "text"], "msg": "String should have at least 5 characters", ...}]}` |
| 503 | A model or data file the endpoint needs is missing on the server (see `docs/model-artifacts.md`) | `{"detail": "..."}` |

## GET /api/health

Response `200`:

```json
{ "status": "ok", "app": "Political Misinformation Detection API", "version": "1.0.0" }
```

The React app polls this every few seconds for the status badge and the offline banner.

## POST /api/predict

Classifies a political claim or tweet with the INT8 DistilBERT model, runs the TF-IDF baseline on the same cleaned text,
and estimates how many users would join the thread with the Ridge spread model. Each successful call is also stored in
the prediction history.

| Field | Type | Required | Notes |
|---|---|---|---|
| `text` | string | yes | 5 to 5000 characters |
| `user_followers` | integer | no | 0 or more; default 1000 |
| `user_verified` | boolean | no | default `false` |

Request:

```json
{
  "text": "BREAKING: Leaked documents confirm election officials destroyed 50,000 valid ballots overnight. SHARE NOW!!!",
  "user_followers": 120,
  "user_verified": false
}
```

Response `200`:

```json
{
  "veracity_label": "misinformation",
  "veracity_score": 0.844,
  "spread_risk": "Low",
  "expected_reach": 5,
  "confidence_breakdown": { "factual": 0.156, "misinformation": 0.844 },
  "preprocessed_text": "BREAKING: Leaked documents confirm election officials destroyed 50,000 valid ballots overnight. SHARE NOW !",
  "baseline_prediction": {
    "model": "TF-IDF + Logistic Regression",
    "label": "misinformation",
    "confidence": 0.9471,
    "scores": { "misinformation": 0.9471, "factual": 0.0529 }
  }
}
```

- `veracity_score` is the probability of `veracity_label`, so it is always 0.5 or more.
- `spread_risk` is `Low`, `Moderate` or `High`; `expected_reach` is the predicted number of users in the reply thread.
- `baseline_prediction` is `null` when `tfidf_logreg.joblib` is not on the server.

## GET /api/predict/history

The most recent successful `/predict` calls, newest first. Batch rows are not included.

| Query | Type | Default | Notes |
|---|---|---|---|
| `limit` | integer | 50 | 1 to 200 |

Response `200`:

```json
{
  "items": [
    {
      "id": 3,
      "created_at": "2026-12-01T04:10:17+00:00",
      "text": "BREAKING: Leaked documents confirm election officials destroyed 50,000 valid ballots overnight. SHARE NOW!!!",
      "veracity_label": "misinformation",
      "veracity_score": 0.844,
      "spread_risk": "Low",
      "expected_reach": 5,
      "user_followers": 120,
      "user_verified": false,
      "baseline_label": "misinformation"
    }
  ],
  "total": 1,
  "capacity": 200
}
```

The history lives in the server's memory: every client sees the same list, it keeps the newest 200 checks, and it is
empty again after a restart. `id` keeps counting up and is never reused.

## DELETE /api/predict/history

Deletes every stored check. Response `200`:

```json
{ "status": "success", "cleared": 1 }
```

`cleared` is the number of checks removed (0 when the history was already empty).

## POST /api/predict/batch

Classifies up to 100 claims in one request. The React batch page splits a CSV of up to 500 rows into requests of 50.
A bad row does not fail the request: it comes back with `status: "error"` and a reason, and the other rows are still
analysed. Results keep the request order.

| Field | Type | Required | Notes |
|---|---|---|---|
| `items` | array | yes | 1 to 100 items |
| `items[].row` | integer | yes | 1 or more; echoed back so a result can be matched to its row |
| `items[].text` | string | no | 1 to 5000 characters, otherwise the row is an error |
| `items[].user_followers` | integer | no | server default when omitted |
| `items[].user_verified` | boolean | no | `false` when omitted |

Request:

```json
{
  "items": [
    { "row": 2, "text": "The city council will meet on Tuesday at 6 pm to discuss the new budget.", "user_followers": 5400, "user_verified": true },
    { "row": 3, "text": "" }
  ]
}
```

Response `200`:

```json
{
  "results": [
    { "row": 2, "status": "ok", "veracity_label": "factual", "veracity_score": 0.9882, "spread_risk": "Low", "expected_reach": 7, "error": null },
    { "row": 3, "status": "error", "veracity_label": null, "veracity_score": null, "spread_risk": null, "expected_reach": null, "error": "Text is empty." }
  ],
  "processed": 1,
  "failed": 1,
  "elapsed_ms": 15
}
```

## GET /api/metrics

Scores of the fine-tuned DistilBERT (FP32, PHEME + PolitiFact test split) next to the TF-IDF baseline, plus Macro F1 on
each PHEME news event when that event was held out of training.

Response `200` (shortened):

```json
{
  "accuracy": 0.9444,
  "precision": 0.8971,
  "recall": 0.8434,
  "macro_f1": 0.8675,
  "roc_auc": 0.9375,
  "confusion_matrix": { "true_positive": 87, "false_positive": 17, "true_negative": 813, "false_negative": 36 },
  "baseline_comparison": { "distilbert_macro_f1": 0.8675, "tfidf_logreg_macro_f1": 0.8241 },
  "tfidf": { "accuracy": 0.9234, "precision": 0.8352, "recall": 0.8141, "macro_f1": 0.8241, "roc_auc": 0.9252 },
  "per_event": [
    { "event": "charliehebdo", "threads": 1884, "distilbert_macro_f1": 0.5276, "tfidf_macro_f1": 0.5256 },
    "..."
  ]
}
```

`roc_auc` is `null` if `backend/reports/distilbert_roc_auc.json` is missing.

## GET /api/cascades/stats

Response `200`:

```json
{
  "total_cascades": 6425,
  "avg_depth": 3.21,
  "avg_virality": 16.46,
  "category_distribution": { "charliehebdo": 2079, "sydneysiege": 1221, "ferguson": 1143, "...": 0 }
}
```

`avg_virality` is the mean number of tweets in a cascade; `category_distribution` counts cascades per PHEME event.

## GET /api/cascades/network

A sample of the user reply graph built from the best-connected users of the largest Louvain communities (224 users in the current sample).

| Query | Type | Required | Notes |
|---|---|---|---|
| `community` | integer | no | 0 or more; only return that community (404 if it is not in the sample) |

Response `200` (shortened):

```json
{
  "nodes": [ { "id": "u875", "label": "u875 (104 threads)", "community": 0, "veracity": "factual" }, "..." ],
  "edges": [ { "source": "u875", "target": "u21510", "weight": 2.0 }, "..." ]
}
```

A node's `veracity` is `misinformation` when the user took part in at least one false-rumour thread. `weight` is the
number of replies exchanged.

## GET /api/cascades/communities

The communities with the highest share of false-rumour participation. Response `200` (one item shown):

```json
[
  {
    "community": 20,
    "users": 528,
    "participations": 697,
    "false_share": 0.1793,
    "top_event": "sydneysiege",
    "event_purity": 0.6514,
    "verified_share": 0.0095,
    "median_followers": 450.0
  }
]
```

## GET /api/cascades/communities/summary

Response `200`:

```json
{ "communities": 143, "modularity": 0.8707, "false_share_overall": 0.0642 }
```
