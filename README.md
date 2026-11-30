# Political and Breaking News Misinformation Detection (COS30049 Assignment 2, Group 1)

This project is the machine learning core of a misinformation detection dashboard. It has three parts:

- **Classification**: a DistilBERT model (quantized to INT8) labels a short post or political claim as factual or
  misinformation. A TF-IDF and Logistic Regression model is the baseline.
- **Clustering**: Louvain and K-Means group the users of the PHEME reply network into communities.
- **Regression**: two Ridge models estimate how many users a post will reach, and turn that into a Low, Moderate or
  High spread risk.

## What is in the zip

| Folder or file | Contents |
|---|---|
| `backend/notebooks/` | Notebooks 01 to 07: data exploration, preprocessing, the TF-IDF baseline, DistilBERT fine-tuning, quantization, community detection and spread prediction |
| `backend/data/processed/` | The processed datasets the final models use: `train.csv`, `val.csv`, `test.csv`, `cascade_features.csv`, `pheme_interactions.csv.gz`, `network_sample.json` |
| `backend/data/eval/contrast_set.csv` | The 40-pair contrast set, used for evaluation only |
| `backend/models/` | The final models: `distilbert_quantized.pt` with `distilbert_tokenizer/`, `tfidf_logreg.joblib`, `community_clusters.joblib`, `spread_regressor.joblib` |
| `backend/reports/` | Metrics and summaries written by the notebooks (`*_metrics.json`, `*.md`) |
| `backend/app/` | The FastAPI service that loads the models and serves predictions |
| `backend/scripts/` | `extract_pheme_interactions.py` (builds the interaction table from the raw PHEME release) and helper scripts |
| `backend/tests/` | Tests for the text cleaner and the model loader |

The raw PHEME release (about 100,000 JSON files) and the full-precision DistilBERT checkpoint are not included
because of their size. Neither is needed to run the notebooks from the processed data or to make predictions.

## 1. Set up the environment with conda

Run these from the folder that holds this README. Either use the environment file:

```bash
conda env create -f environment.yml
conda activate ml-env
```

Or build the same environment by hand:

```bash
conda create -n ml-env python=3.11 -y
conda activate ml-env
pip install torch==2.14.1 transformers==5.18.0 -r backend/requirements.txt jupyterlab ipykernel
```

Check that it works:

```bash
cd backend
python -m pytest tests -q
```

The scikit-learn, joblib, numpy and pandas versions in `backend/requirements.txt` are pinned because the saved
`.joblib` models are pickles of scikit-learn objects and may not load under other versions.

## 2. Process the data

Open the notebooks in Jupyter with the `ml-env` environment, from inside `backend/notebooks/`:

```bash
cd backend/notebooks
jupyter lab
```

The processed datasets are already in `backend/data/processed/`, so you can skip straight to training. To rebuild
them:

1. `01_data_exploration.ipynb` profiles the raw PolitiFact and PHEME data and writes `backend/reports/eda_summary.md`.
2. `02_preprocessing.ipynb` cleans the text, assigns the veracity labels, removes duplicates and writes
   `train.csv`, `val.csv`, `test.csv` and `cascade_features.csv`. It uses `clean_political_text` from
   `backend/app/services/preprocessor.py`, the same function the API uses, so training and prediction text are cleaned
   the same way.

Rebuilding needs raw files that are too large for the zip. The PolitiFact CSVs (`backend/data/fakenewsnet_politifact/`)
and the per-thread veracity labels (`backend/data/pheme_veracity_labels.csv`) are included. The pre-built PHEME graph
file goes in `backend/data/pheme_political/pheme_cascades.gpickle`. The PHEME veracity release comes from figshare
(https://doi.org/10.6084/m9.figshare.6392078.v1) and is unzipped into `backend/data/pheme_veracity/`. Then
`python backend/scripts/extract_pheme_interactions.py` rebuilds `pheme_interactions.csv.gz`.

## 3. Train the models

Run each notebook from top to bottom. Each one reads the processed files and writes its model to `backend/models/`
and its metrics to `backend/reports/`.

| Notebook | Trains | Writes | Time |
|---|---|---|---|
| `03_baseline_tfidf.ipynb` | TF-IDF and Logistic Regression, tuned on the validation split | `tfidf_logreg.joblib`, `tfidf_logreg_metrics.json` | under a minute on a CPU |
| `04_distilbert_finetune.ipynb` | DistilBERT, fine-tuned with class-weighted loss | `distilbert_finetuned/`, `distilbert_metrics.json`, `distilbert_results.md` | about 6 minutes on a GPU or Apple MPS; much slower on a CPU |
| `05_quantization.ipynb` | INT8 dynamic quantization of the DistilBERT model | `distilbert_quantized.pt`, `distilbert_tokenizer/`, `quantization_benchmark.md` | a few minutes on a CPU |
| `06_community_detection.ipynb` | Louvain and K-Means user communities | `community_clusters.joblib`, `community_metrics.json` | a few minutes on a CPU |
| `07_spread_prediction.ipynb` | Ridge reach models for live posts and new claims | `spread_regressor.joblib`, `spread_metrics.json` | under a minute on a CPU |

Notebook 05 needs the output of notebook 04. The other notebooks can run in any order after notebook 02. Every
notebook uses `random_state=42`. In any new script, import `torch` before `sklearn`, because loading scikit-learn's
OpenMP library first can crash torch on some machines.

## 4. Make predictions

**With the API.** Start the server from `backend/`:

```bash
cd backend
uvicorn app.main:app --port 8000
```

Then send a claim:

```bash
curl -X POST http://localhost:8000/api/predict -H "Content-Type: application/json" -d '{"text": "Officials confirmed the vote count was changed overnight", "user_followers": 1000, "user_verified": false}'
```

The reply holds `veracity_label` (`factual` or `misinformation`), `veracity_score`, `spread_risk` (Low, Moderate or
High), `expected_reach` and the cleaned text. Interactive docs are at http://localhost:8000/docs.

**From Python.** Run this from `backend/`:

```python
import torch  # import torch before sklearn
from app.services.inference import load_models, predict_claim
from app.services.preprocessor import preprocess_political_text

models = load_models()
text = preprocess_political_text("BREAKING: polling stations closed early, share before it gets deleted!!")
print(predict_claim(text, models["distilbert"], models["tokenizer"]))
```

To use the TF-IDF baseline or the spread model directly, open the file with `joblib.load`. Each file is a
dictionary that holds the fitted model and its metadata, so read its keys first.
