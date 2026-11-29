# Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
# Core Responsibility: Read the REAL Assignment 2 results (reports/*.json, processed CSV/JSON) and shape them for the API
# Key Interface/Contract: get_model_metrics(), get_cascade_stats(), get_network(), get_top_communities(),
#   get_community_summary() consumed by routes/metrics.py and routes/cascades.py.
#   Returns plain dicts; FastAPI validates them with the models in schemas.py.

import json
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict, List, Optional

import pandas as pd

# This file is backend/app/services/analytics.py, so parents[2] is the backend/ folder.
BACKEND_DIR = Path(__file__).resolve().parents[2]
REPORTS_DIR = BACKEND_DIR / "reports"
PROCESSED_DIR = BACKEND_DIR / "data" / "processed"


class DataNotFoundError(RuntimeError):
    """Raised when a results file from Assignment 2 is missing (the route turns this into HTTP 503)."""


@lru_cache(maxsize=None)
def _read_json(path: Path) -> Any:
    """Read a JSON file once and keep it in memory (the files do not change while the server runs)."""
    if not path.exists():
        raise DataNotFoundError(f"Required data file not found: {path.name}")
    return json.loads(path.read_text(encoding="utf-8"))


@lru_cache(maxsize=1)
def _load_cascades(path: Path) -> pd.DataFrame:
    """Read only the three columns we need from cascade_features.csv, once."""
    if not path.exists():
        raise DataNotFoundError(f"Required data file not found: {path.name}")
    return pd.read_csv(path, usecols=["event", "max_depth", "cascade_size"])


def _clean_event(name: str) -> str:
    """'charliehebdo-all-rnr-threads' -> 'charliehebdo' (a shorter label for charts)."""
    return name.replace("-all-rnr-threads", "")


def get_model_metrics() -> Dict[str, Any]:
    """Test-split metrics of DistilBERT and the TF-IDF baseline, taken from the notebooks' own JSON output."""
    bert = _read_json(REPORTS_DIR / "distilbert_metrics.json")
    tfidf = _read_json(REPORTS_DIR / "tfidf_logreg_metrics.json")

    # ROC-AUC lives in a separate file that is optional: if it is missing, the field is simply None
    # (the frontend then hides that bar) instead of the whole endpoint failing.
    try:
        roc_auc = _read_json(REPORTS_DIR / "distilbert_roc_auc.json")["fp32"]["roc_auc"]
    except (DataNotFoundError, KeyError):
        roc_auc = None

    return {
        "accuracy": bert["accuracy"],
        "precision": bert["precision"],
        "recall": bert["recall"],
        "macro_f1": bert["macro_f1"],
        "roc_auc": roc_auc,
        "confusion_matrix": bert["confusion_matrix"],
        "baseline_comparison": bert["baseline_comparison"],
        "tfidf": {
            "accuracy": tfidf["accuracy"],
            "precision": tfidf["precision"],
            "recall": tfidf["recall"],
            "macro_f1": tfidf["macro_f1"],
            "roc_auc": tfidf["roc_auc"],
        },
        # Macro F1 on each news event the models never saw in training (the honest "limits" chart).
        "per_event": [
            {
                "event": _clean_event(e["event"]),
                "threads": e["threads"],
                "distilbert_macro_f1": e["distilbert_macro_f1"],
                "tfidf_macro_f1": e["tfidf_macro_f1"],
            }
            for e in bert["per_event"]
        ],
    }


def get_cascade_stats() -> Dict[str, Any]:
    """Summary of the PHEME cascades, computed from cascade_features.csv."""
    df = _load_cascades(PROCESSED_DIR / "cascade_features.csv")
    counts = df["event"].map(_clean_event).value_counts()
    return {
        "total_cascades": int(len(df)),
        "avg_depth": round(float(df["max_depth"].mean()), 2),
        "avg_virality": round(float(df["cascade_size"].mean()), 2),  # mean tweets per cascade
        "category_distribution": {name: int(n) for name, n in counts.items()},
    }


def get_network(community: Optional[int] = None) -> Dict[str, List[Dict[str, Any]]]:
    """Nodes and edges for the D3 graph.
    If `community` is given, keep only that community's nodes and the edges whose two ends are both kept."""
    graph = _read_json(PROCESSED_DIR / "network_sample.json")
    nodes, edges = graph["nodes"], graph["edges"]

    if community is not None:
        nodes = [n for n in nodes if n["community"] == community]
        keep = {n["id"] for n in nodes}
        edges = [e for e in edges if e["source"] in keep and e["target"] in keep]
    return {"nodes": nodes, "edges": edges}


def get_top_communities() -> List[Dict[str, Any]]:
    """Communities with the highest share of false-rumour participation (for a bar chart)."""
    return _read_json(REPORTS_DIR / "community_metrics.json")["top_communities_by_false_share"]


def get_community_summary() -> Dict[str, Any]:
    """Headline Louvain numbers for the Network page."""
    data = _read_json(REPORTS_DIR / "community_metrics.json")
    return {
        "communities": data["louvain"]["communities"],
        "modularity": data["louvain"]["modularity"],
        "false_share_overall": data["false_share_overall"],
    }
