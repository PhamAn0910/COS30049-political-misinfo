# Role/Owner: Member 2 (ML & Data Engineering Lead)
# Core Responsibility: Measure DistilBERT's ROC-AUC on the test split, which notebook 04 did not record
# Key Interface/Contract: reads backend/models/distilbert_finetuned and distilbert_quantized.pt; writes backend/reports/distilbert_roc_auc.json

"""
Assignment 1 asks for ROC-AUC >= 0.82 (NFR-03, Gate 2), but notebook 04 saved only threshold metrics.
Re-running it would retrain the model, so this script re-scores the 953-row test split with the saved
models instead. Before reporting anything it checks that the argmax predictions reproduce the confusion
matrix in distilbert_metrics.json (FP32) and the accuracy in quantization_benchmark.md (INT8), which proves
it scores the same model on the same text as the notebooks.

Run from the repo root (needs distilbert_finetuned/, which is gitignored):
    python backend/scripts/score_distilbert_roc_auc.py
"""

import json
import sys
from pathlib import Path

# torch is imported before sklearn on purpose: in ml-env both ship their own libomp, and loading sklearn's first
# makes torch's CPU kernels segfault.
import torch

import numpy as np
import pandas as pd
from sklearn.metrics import average_precision_score, confusion_matrix, roc_auc_score
from torch.utils.data import DataLoader
from transformers import AutoModelForSequenceClassification, AutoTokenizer, DataCollatorWithPadding

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))  # the service loader is the single source of truth for the INT8 file
from app.services.inference import TOKENIZER_DIR_NAME, _load_distilbert

MODELS = ROOT / "backend" / "models"
REPORTS = ROOT / "backend" / "reports"
TEST_CSV = ROOT / "backend" / "data" / "processed" / "test.csv"
OUT = REPORTS / "distilbert_roc_auc.json"
MAX_LENGTH, BATCH_SIZE = 256, 16  # same as notebooks 04 and 05
INT8_ACCURACY = 0.9433  # quantization_benchmark.md, test split


@torch.inference_mode()
def p_misinformation(model, tokenizer, texts) -> np.ndarray:
    # Softmax probability of class 1, the score ROC-AUC ranks by; argmax of it gives the notebook's predictions.
    encodings = tokenizer(texts, truncation=True, max_length=MAX_LENGTH)
    items = [{key: encodings[key][i] for key in encodings} for i in range(len(texts))]
    loader = DataLoader(items, batch_size=BATCH_SIZE, collate_fn=DataCollatorWithPadding(tokenizer))
    return np.concatenate([torch.softmax(model(**batch).logits, dim=-1)[:, 1].numpy() for batch in loader])


def main() -> None:
    test = pd.read_csv(TEST_CSV)
    test["text_clean"] = test["text_clean"].fillna("")
    assert len(test) == 953, "test split changed: re-check notebook 02"
    y, texts = test["label"].to_numpy(), test["text_clean"].tolist()

    fp32 = AutoModelForSequenceClassification.from_pretrained(MODELS / "distilbert_finetuned").eval()
    fp32_tokenizer = AutoTokenizer.from_pretrained(MODELS / "distilbert_finetuned")
    int8, int8_tokenizer = _load_distilbert(MODELS / "distilbert_quantized.pt", MODELS / TOKENIZER_DIR_NAME)
    scores = {"fp32": p_misinformation(fp32, fp32_tokenizer, texts),
              "int8": p_misinformation(int8, int8_tokenizer, texts)}

    # Guard: the scored models must be the ones behind the saved metrics, or the ROC-AUC describes a different model.
    recorded = json.loads((REPORTS / "distilbert_metrics.json").read_text())["confusion_matrix"]
    tn, fp, fn, tp = (int(v) for v in confusion_matrix(y, scores["fp32"] >= 0.5, labels=[0, 1]).ravel())
    reproduced = {"true_positive": tp, "false_positive": fp, "true_negative": tn, "false_negative": fn}
    assert reproduced == recorded, f"FP32 predictions {reproduced} do not match distilbert_metrics.json {recorded}"
    int8_accuracy = float(((scores["int8"] >= 0.5) == y).mean())
    assert abs(int8_accuracy - INT8_ACCURACY) < 5e-4, f"INT8 accuracy {int8_accuracy:.4f} != {INT8_ACCURACY}"

    report = {
        "split": "test",
        "rows": len(test),
        "positives": int(y.sum()),
        "score": "softmax P(misinformation)",
        "assignment1_target_roc_auc": 0.82,
        "fp32": {"roc_auc": round(roc_auc_score(y, scores["fp32"]), 4),
                 "average_precision": round(average_precision_score(y, scores["fp32"]), 4)},
        "int8": {"roc_auc": round(roc_auc_score(y, scores["int8"]), 4),
                 "average_precision": round(average_precision_score(y, scores["int8"]), 4)},
        "check": {"fp32_confusion_matrix_matches_distilbert_metrics": True,
                  "int8_accuracy": round(int8_accuracy, 4)},
        "versions": {"torch": torch.__version__},
    }
    OUT.write_text(json.dumps(report, indent=1) + "\n")
    print(json.dumps(report, indent=1))


if __name__ == "__main__":
    main()
