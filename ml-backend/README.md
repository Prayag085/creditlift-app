# CreditLift Phase 2 — Machine Learning Backend (FastAPI + Random Forest)

This directory contains the Python ML training pipeline, evaluation scripts, saved model artifacts, dataset documentation, and FastAPI inference server for **CreditLift Phase 2**.

> **Educational Boundary:** The trained Random Forest Classifier analyzes the public **UCI Default of Credit Card Clients** dataset (`Taiwan, 2005`). It does **not** calculate an official CIBIL score, guarantee loan approval, or predict an individual's real credit bureau score.

---

## Directory Structure

```text
ml-backend/
├── app/
│   ├── __init__.py
│   ├── main.py            # FastAPI server, CORS, /health, /model-info, POST /predict-credit-risk
│   ├── model_loader.py    # Singleton artifact loader (model + preprocessor + metadata)
│   ├── schemas.py         # Pydantic request/response validation schemas
│   └── prediction.py      # Inference, probability formatting, input highlights & disclaimers
├── training/
│   ├── train_model.py     # Reproducible training, 5-fold CV & artifact saving
│   └── evaluate_model.py  # Holdout classification report + PNG visualization generator
├── models/
│   ├── random_forest_model.joblib
│   ├── preprocessing_pipeline.joblib
│   ├── model_metadata.json
│   ├── confusion_matrix.png
│   └── feature_importance.png
├── dataset/
│   ├── README.md
│   └── default_of_credit_card_clients.xls
├── requirements.txt
└── README.md
```

---

## Setup & Installation

From the repository root:

```bash
cd ml-backend
pip install -r requirements.txt
```

*(Recommended: create a Python 3.10+ virtual environment before installing.)*

---

## Training & Evaluating the Model

The trained artifacts are already generated under `ml-backend/models/`. To retrain or re-evaluate reproducibly (`random_state=42`):

```bash
# Train the Random Forest model & save artifacts
python training/train_model.py

# Print full classification report & regenerate confusion_matrix.png / feature_importance.png
python training/evaluate_model.py
```

### Real Evaluation Results (UCI Holdout Test Set — 5,989 records)

- **Cleaned Dataset:** 29,944 records (56 exact duplicates removed after dropping `ID` and `SEX`)
- **Class Distribution:** `Lower Risk (0)`: 23,320 (77.88%) · `Higher Risk (1)`: 6,624 (22.12%)
- **Selected Model:** `RandomForestClassifier(n_estimators=300, max_depth=12, min_samples_split=10, min_samples_leaf=5, class_weight="balanced_subsample", random_state=42)`

| Metric | Unweighted Baseline RF | Balanced Tuned RF (Selected) |
|---|---|---|
| **Accuracy** | 81.15% | **78.64%** |
| **Precision (Higher Risk)** | 63.54% | **51.65%** |
| **Recall (Higher Risk)** | 34.72% | **54.26%** |
| **F1 Score (Higher Risk)** | 0.449 | **0.529** |
| **Macro F1** | 0.668 | **0.696** |
| **ROC-AUC** | 0.748 | **0.766** |

**5-Fold Stratified Cross-Validation (Selected Model):**
- Accuracy: `79.37% ± 0.49%`
- Higher-Risk Recall: `55.80%`
- Higher-Risk F1: `0.5448 ± 0.0110`
- ROC-AUC: `0.7824 ± 0.0066`

**Holdout Confusion Matrix:**
- True Negatives (`Lower Risk` correctly predicted): `3,991`
- False Positives: `673`
- False Negatives: `606`
- True Positives (`Higher Risk` correctly predicted): `719`

> **Why accuracy alone is misleading here:** Because 77.88% of records are `Lower Risk`, a trivial model predicting `Lower Risk` for every record achieves 77.88% accuracy while catching **0%** of defaults. Using `class_weight="balanced_subsample"` significantly improved Higher-Risk Recall (`34.72% → 54.26%`), F1 (`0.449 → 0.529`), and ROC-AUC (`0.748 → 0.766`).

---

## Running the FastAPI Backend

```bash
cd ml-backend
python -m uvicorn app.main:app --reload --port 8000
```

Interactive Swagger docs: `http://localhost:8000/docs`

### API Endpoints

- `GET /health` — Service health and model-load status
- `GET /model-info` — Real dataset metadata, CV/test metrics, confusion matrix, and feature importances
- `POST /predict-credit-risk` — Validates all 22 exact model features and returns classification, probabilities, interpretation, observed input factors, recommendations, and disclaimer

### Example Request (`POST /predict-credit-risk`)

```json
{
  "LIMIT_BAL": 150000,
  "EDUCATION": 2,
  "MARRIAGE": 2,
  "AGE": 30,
  "PAY_1": 0,
  "PAY_2": 0,
  "PAY_3": 0,
  "PAY_4": 0,
  "PAY_5": -1,
  "PAY_6": -1,
  "BILL_AMT1": 24000,
  "BILL_AMT2": 21500,
  "BILL_AMT3": 19000,
  "BILL_AMT4": 15000,
  "BILL_AMT5": 12000,
  "BILL_AMT6": 10000,
  "PAY_AMT1": 10000,
  "PAY_AMT2": 9500,
  "PAY_AMT3": 8000,
  "PAY_AMT4": 15000,
  "PAY_AMT5": 12000,
  "PAY_AMT6": 10000
}
```

### CORS

Allowed origins include `http://localhost:5173`, `http://127.0.0.1:5173`, `http://localhost:4173`, `http://127.0.0.1:4173`, and `http://localhost:3000`.
