# Political and Breaking News Misinformation Detection (COS30049 Assignment 3, Group 1)

A web app that checks whether a political claim or a breaking-news tweet reads like misinformation, and estimates how
far it might spread. A React front end talks to a FastAPI back end, which runs the models trained in Assignment 2:

- **Classification**: a fine-tuned DistilBERT (quantized to INT8) labels the text as factual or misinformation. A TF-IDF
  and Logistic Regression model runs on the same text so the two can be compared.
- **Regression**: a Ridge model estimates how many users would join the reply thread and turns that into a Low,
  Moderate or High spread risk.
- **Clustering**: Louvain communities of the PHEME reply network, shown as an interactive echo-chamber graph.

## What the app does

| Page | URL | What you can do |
|---|---|---|
| Check a claim | `/` | Type or pick a sample claim, get the verdict, confidence, spread risk and the TF-IDF verdict side by side. Every check is added to a "Recent checks" table and a chart that update straight away; the list can be exported as CSV or cleared. |
| Batch check | `/batch` | Upload a CSV of up to 500 claims, see a verdict split and spread-risk chart, filter and sort the table, export the results. A CSV that also says who replied to whom grows a reply-network graph while it is scored, then shows its Louvain communities. |
| Model insights | `/model` | Test-set scores, radar chart, confusion matrix, scores on unseen news events, cascades per event and the most misinformation-prone communities. |
| Echo chambers | `/network` | Zoom, pan, drag, filter and search a D3 graph of users and replies; export it as SVG. |
| About | `/about` | How the system works and what its limits are. |

Every page has its own URL, so refresh, the Back button and shared links work. The menu folds into a button on
screens narrower than 768 px, and the moon/sun button in the top bar switches between light and dark mode.

### Batch CSV format

The first line names the columns. Only `text` is required; old files with just `text`, `followers` and `verified` work
as before.

| Column | Required | Meaning |
|---|---|---|
| `text` (or `claim`, `tweet`, `content`, `statement`) | yes | The post to check, up to 5000 characters |
| `followers` | no | Author's follower count, a whole number |
| `verified` | no | `true`/`false` (also yes/no, 1/0) |
| `user_id` | for the graph | Who posted it: letters, digits and `_ . : -`, up to 64 characters |
| `reply_to_user_id` | for the graph | Whom it replies to; empty for a thread's first post. Must be a `user_id` that appears in the file |
| `thread_id` | no | Conversation the post belongs to (same id rules) |
| `minutes_after_source` | no | Minutes since the thread's first post, 0 or more |

With both `user_id` and `reply_to_user_id`, the rows are sent in chunks of 20 and a user appears in the graph as soon as
one of their posts is scored (red when the model flagged any of them). When the run ends the page calls
`POST /api/network/build` and the graph can be coloured by community. A row with a bad id or a reply to a user who is
not in the file is listed with its spreadsheet row number and skipped.

The "Download demo dataset" link on the Batch page gives `frontend/public/samples/pheme-network-demo.csv`: 305 real
tweets from six PHEME threads in the test split (never seen in training), with user ids replaced by `u001`, `u002`, ...
and handles and links masked as `@USER` and `[URL]`. PHEME is CC BY 4.0
(https://doi.org/10.6084/m9.figshare.6392078.v1). `python backend/scripts/build_demo_network_csv.py` rebuilds it from the
raw release.

## Folder layout

| Folder or file | Contents |
|---|---|
| `frontend/` | React 18 + Vite app (Tailwind CSS v4, Recharts, D3, axios, react-router) |
| `backend/app/` | FastAPI service: `routes/` (endpoints), `services/` (models, history, analytics), `models/` (request and response schemas) |
| `backend/models/` | The trained models the API loads: `distilbert_quantized.pt` with `distilbert_tokenizer/`, `tfidf_logreg.joblib`, `spread_regressor.joblib`, `community_clusters.joblib` |
| `backend/data/processed/`, `backend/reports/` | Processed datasets and the metrics files the analytics endpoints read |
| `backend/tests/` | pytest suite for the API, models and helpers |
| `backend/notebooks/` | Assignment 2 notebooks 01 to 07 that built the data and models |
| `docs/api-reference.md` | Every endpoint with its request and response JSON |
| `extension/` | Chrome extension (Manifest V3) that checks highlighted text on any page through `POST /api/predict` |

## Requirements

- Conda (Anaconda or Miniconda) for Python 3.11 and the ML libraries.
- Node.js 20.19 or newer (Vite 8 needs it) with npm.
- About 1 GB of free memory for the backend while the models are loaded.

## 1. Set up the Python environment

From the folder that holds this README:

```bash
conda env create -f environment.yml
conda activate ml-env
```

Or by hand:

```bash
conda create -n ml-env python=3.11 -y
conda activate ml-env
pip install torch==2.14.1 transformers==5.18.0 -r backend/requirements.txt jupyterlab ipykernel
```

The scikit-learn, joblib, numpy and pandas versions in `backend/requirements.txt` are pinned because the saved
`.joblib` models are pickles of scikit-learn objects and may not load under other versions.

## 2. Put the model files in place

The submission zip already contains every model in `backend/models/`. In a fresh clone of the git repository the
quantized DistilBERT file is missing, because it is 139 MB; download it from the GitHub release:

```bash
gh release download model-v2 -p "*.pt" -D backend/models
```

[docs/model-artifacts.md](docs/model-artifacts.md) explains the other ways to get it and how to check its hash. Without
the file the server still starts and every page except the claim checks works; `/api/predict` then answers 503.

## 3. Run the backend

```bash
cd backend
uvicorn app.main:app --port 8000
```

Wait for `Application startup complete` (the models take a few seconds to load). Check it with
http://localhost:8000/api/health, and see every endpoint at http://localhost:8000/docs.

## 4. Run the frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The dev server forwards every `/api` request to the backend on port 8000. If your backend
runs elsewhere, start the frontend with `API_PROXY_TARGET=http://127.0.0.1:8010 npm run dev`.

To check a production build: `npm run build`, then `npm run preview` (it serves the built app on port 4173 with the
same `/api` forwarding).

## 5. Run the tests

```bash
cd backend
python -m pytest -q
```

Tests that need the real DistilBERT file are skipped when it is missing. Frontend changes are checked with
`npm run build`, and new screens follow [docs/design-guidelines.md](docs/design-guidelines.md).

## 6. Chrome extension (optional)

`extension/` checks text on any web page, the way Google Translate works on a selection. It calls the same
`POST /api/predict` as the web app, so the backend from step 3 must be running.

1. Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and pick the `extension/` folder.
2. On any page, highlight a claim. Then either click the small yellow button that appears next to it, or right-click
   and choose **Check "…" for misinformation**. A card under the text shows the verdict, the confidence and the TF-IDF
   result.
3. The toolbar icon opens a box where you can paste text. Pages that cannot show the card (Chrome's PDF viewer,
   `chrome://` pages, the Web Store) open this box with the highlighted text filled in.

The extension's **Settings** page (right-click the toolbar icon, then **Options**) sets the backend URL (default
`http://localhost:8000`) and turns the yellow button off. Saving a URL that is not on `localhost` asks Chrome for access
to that site. After editing the extension's files, click the reload icon on its card in `chrome://extensions` and
refresh any open pages.

What to keep in mind:

- The text must be 5 to 5000 characters, the same limits as the web app.
- The model was trained on short political claims and tweets. Long passages or other topics give less reliable
  results, and the card says so.
- Spread risk is not shown, because a selection carries no follower count or verified status.
- Every check is also added to the web app's "Recent checks", since it goes through the same endpoint.

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Server status |
| POST | `/api/predict` | Classify one claim and estimate its spread |
| GET | `/api/predict/history` | Recent claim checks, newest first |
| DELETE | `/api/predict/history` | Delete all recent claim checks |
| POST | `/api/predict/batch` | Classify up to 100 claims in one request |
| GET | `/api/metrics` | Test-set scores of DistilBERT and the TF-IDF baseline |
| GET | `/api/cascades/stats` | Summary of the PHEME reply cascades |
| GET | `/api/cascades/network` | User interaction graph sample |
| GET | `/api/cascades/communities` | Communities with the most false-rumour activity |
| GET | `/api/cascades/communities/summary` | Headline Louvain numbers |
| POST | `/api/network/build` | Louvain communities of a reply network sent by the client |

Request and response examples for each one are in [docs/api-reference.md](docs/api-reference.md). A quick test:

```bash
curl -X POST http://localhost:8000/api/predict -H "Content-Type: application/json" -d '{"text": "Officials confirmed the vote count was changed overnight", "user_followers": 1000, "user_verified": false}'
```

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| Red "Backend Offline" badge, claim form locked | The backend is not running or still loading. Start it (step 3) and wait a few seconds; the page checks again by itself. |
| "The model is not ready yet" | `backend/models/distilbert_quantized.pt` is missing. See step 2. |
| `ModuleNotFoundError` when starting the backend | The `ml-env` environment is not active. Run `conda activate ml-env`. |
| The backend crashes on start with an OpenMP error | Import `torch` before `sklearn` in any new script; the app already does. |
| `npm run dev` fails with a Node version error | Install Node.js 20.19 or newer. |
| Recent checks are gone | The history is kept in the server's memory and empties when the backend restarts. |

# Assignment 2: data and training

The steps below rebuild the data and models from the notebooks. They are not needed to run the app.

## A. Process the data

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

## B. Train the models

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


## C. Use the models from Python

Run this from `backend/`:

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
