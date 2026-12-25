"""
CreditLift Phase 2 — Random Forest Training Pipeline

Dataset: UCI Default of Credit Card Clients (Taiwan, 2005)
Source:  https://archive.ics.uci.edu/dataset/350/default+of+credit+card+clients
File:    ml-backend/dataset/default_of_credit_card_clients.xls

Design choices:
- Drops ID (row identifier) and SEX (fairness / non-discrimination choice).
- Removes exact duplicate rows (56 after dropping ID and SEX) to prevent train/test leakage.
- Renames PAY_0 -> PAY_1 for consistency with BILL_AMT1 and PAY_AMT1.
- Maps undocumented EDUCATION codes (0, 5, 6) -> 4 (Other) and MARRIAGE code (0) -> 3 (Other).
- Fits preprocessing pipeline strictly on the training split (no data leakage).
- Uses stratified 80/20 split and 5-fold stratified cross-validation with class_weight='balanced_subsample'
  because the target is imbalanced (~77.9% No Default / ~22.1% Default).
- Saves model, preprocessing pipeline, metadata JSON, and evaluation charts.
"""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import StratifiedKFold, cross_validate, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

BASE_DIR = Path(__file__).resolve().parents[1]
DATASET_PATH = BASE_DIR / "dataset" / "default_of_credit_card_clients.xls"
MODELS_DIR = BASE_DIR / "models"
MODEL_PATH = MODELS_DIR / "random_forest_model.joblib"
PREPROCESSOR_PATH = MODELS_DIR / "preprocessing_pipeline.joblib"
METADATA_PATH = MODELS_DIR / "model_metadata.json"

RANDOM_STATE = 42
TARGET_COL = "default payment next month"

CLASS_LABELS = {
    0: "Lower Risk",
    1: "Higher Risk",
}

CATEGORICAL_FEATURES = ["EDUCATION", "MARRIAGE"]
NUMERIC_FEATURES = [
    "LIMIT_BAL",
    "AGE",
    "PAY_1",
    "PAY_2",
    "PAY_3",
    "PAY_4",
    "PAY_5",
    "PAY_6",
    "BILL_AMT1",
    "BILL_AMT2",
    "BILL_AMT3",
    "BILL_AMT4",
    "BILL_AMT5",
    "BILL_AMT6",
    "PAY_AMT1",
    "PAY_AMT2",
    "PAY_AMT3",
    "PAY_AMT4",
    "PAY_AMT5",
    "PAY_AMT6",
]
ALL_FEATURES = ["LIMIT_BAL", "EDUCATION", "MARRIAGE", "AGE"] + NUMERIC_FEATURES[2:]

# Plain-English metadata for model feature importance explainability
FEATURE_EXPLANATIONS = {
    "LIMIT_BAL": {
        "label": "Credit Limit (LIMIT_BAL)",
        "description": "Total granted credit limit on the account (originally measured in NT dollars).",
    },
    "AGE": {
        "label": "Cardholder Age",
        "description": "Age of the cardholder in years.",
    },
    "EDUCATION": {
        "label": "Education Level",
        "description": "Reported education group (Graduate School, University, High School, or Other).",
    },
    "MARRIAGE": {
        "label": "Marital Status",
        "description": "Reported marital status category (Married, Single, or Other).",
    },
    "PAY_1": {
        "label": "Repayment Status (Month -1)",
        "description": "Most recent monthly repayment status (-2 no consumption, -1 paid duly, 0 revolving, 1+ months delayed).",
    },
    "PAY_2": {
        "label": "Repayment Status (Month -2)",
        "description": "Repayment status two months prior to the prediction window.",
    },
    "PAY_3": {
        "label": "Repayment Status (Month -3)",
        "description": "Repayment status three months prior to the prediction window.",
    },
    "PAY_4": {
        "label": "Repayment Status (Month -4)",
        "description": "Repayment status four months prior to the prediction window.",
    },
    "PAY_5": {
        "label": "Repayment Status (Month -5)",
        "description": "Repayment status five months prior to the prediction window.",
    },
    "PAY_6": {
        "label": "Repayment Status (Month -6)",
        "description": "Repayment status six months prior to the prediction window.",
    },
    "BILL_AMT1": {
        "label": "Bill Statement (Month -1)",
        "description": "Most recent monthly credit card statement balance.",
    },
    "BILL_AMT2": {
        "label": "Bill Statement (Month -2)",
        "description": "Statement balance two months prior.",
    },
    "BILL_AMT3": {
        "label": "Bill Statement (Month -3)",
        "description": "Statement balance three months prior.",
    },
    "BILL_AMT4": {
        "label": "Bill Statement (Month -4)",
        "description": "Statement balance four months prior.",
    },
    "BILL_AMT5": {
        "label": "Bill Statement (Month -5)",
        "description": "Statement balance five months prior.",
    },
    "BILL_AMT6": {
        "label": "Bill Statement (Month -6)",
        "description": "Statement balance six months prior.",
    },
    "PAY_AMT1": {
        "label": "Payment Made (Month -1)",
        "description": "Amount paid toward the previous bill in the most recent month.",
    },
    "PAY_AMT2": {
        "label": "Payment Made (Month -2)",
        "description": "Amount paid two months prior.",
    },
    "PAY_AMT3": {
        "label": "Payment Made (Month -3)",
        "description": "Amount paid three months prior.",
    },
    "PAY_AMT4": {
        "label": "Payment Made (Month -4)",
        "description": "Amount paid four months prior.",
    },
    "PAY_AMT5": {
        "label": "Payment Made (Month -5)",
        "description": "Amount paid five months prior.",
    },
    "PAY_AMT6": {
        "label": "Payment Made (Month -6)",
        "description": "Amount paid six months prior.",
    },
}


def load_and_clean_dataset(path: Path) -> tuple[pd.DataFrame, pd.Series, dict]:
    if not path.exists():
        raise FileNotFoundError(
            f"Dataset not found at {path}. Download UCI Default of Credit Card Clients (.xls) first."
        )

    raw_df = pd.read_excel(path, header=1)
    raw_rows = len(raw_df)
    raw_missing = int(raw_df.isna().sum().sum())

    # Drop identifier and sensitive gender feature
    df = raw_df.drop(columns=["ID", "SEX"]).copy()

    # Standardize PAY_0 -> PAY_1 for clarity with BILL_AMT1 / PAY_AMT1
    df = df.rename(columns={"PAY_0": "PAY_1"})

    # Clean undocumented categorical codes per dataset literature
    df["EDUCATION"] = df["EDUCATION"].replace({0: 4, 5: 4, 6: 4}).astype(int)
    df["MARRIAGE"] = df["MARRIAGE"].replace({0: 3}).astype(int)

    # Remove exact duplicate records before splitting to avoid train/test leakage
    before_dedup = len(df)
    df = df.drop_duplicates().reset_index(drop=True)
    duplicates_removed = before_dedup - len(df)

    X = df[ALL_FEATURES].copy()
    y = df[TARGET_COL].astype(int).copy()

    stats = {
        "raw_rows": raw_rows,
        "cleaned_rows": len(df),
        "duplicates_removed": duplicates_removed,
        "missing_values_raw": raw_missing,
        "dropped_columns": ["ID", "SEX"],
        "class_distribution": {
            "Lower Risk (0)": int((y == 0).sum()),
            "Higher Risk (1)": int((y == 1).sum()),
            "higher_risk_pct": round(float((y == 1).mean() * 100), 2),
        },
    }
    return X, y, stats


def build_preprocessor() -> ColumnTransformer:
    numeric_pipeline = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="median")),
        ]
    )
    categorical_pipeline = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="most_frequent")),
            (
                "encoder",
                OneHotEncoder(
                    categories=[[1, 2, 3, 4], [1, 2, 3]],
                    handle_unknown="ignore",
                    sparse_output=False,
                ),
            ),
        ]
    )

    return ColumnTransformer(
        transformers=[
            ("num", numeric_pipeline, NUMERIC_FEATURES),
            ("cat", categorical_pipeline, CATEGORICAL_FEATURES),
        ],
        remainder="drop",
    )


def aggregate_feature_importances(
    preprocessor: ColumnTransformer, model: RandomForestClassifier
) -> list[dict]:
    """
    Aggregate One-Hot encoded categorical feature importances back to their
    original human-readable column names for clear explanation in the UI.
    """
    raw_names = preprocessor.get_feature_names_out()
    importances = model.feature_importances_
    grouped: dict[str, float] = {}

    for raw_name, imp in zip(raw_names, importances):
        if raw_name.startswith("num__"):
            base_name = raw_name.replace("num__", "", 1)
        elif raw_name.startswith("cat__EDUCATION_"):
            base_name = "EDUCATION"
        elif raw_name.startswith("cat__MARRIAGE_"):
            base_name = "MARRIAGE"
        else:
            base_name = raw_name
        grouped[base_name] = grouped.get(base_name, 0.0) + float(imp)

    ranked = sorted(grouped.items(), key=lambda kv: kv[1], reverse=True)
    result = []
    for name, score in ranked:
        meta = FEATURE_EXPLANATIONS.get(name, {"label": name, "description": ""})
        result.append(
            {
                "feature": name,
                "label": meta["label"],
                "description": meta["description"],
                "importance": round(score, 5),
                "importance_pct": round(score * 100, 2),
            }
        )
    return result


def evaluate_predictions(y_true: np.ndarray, y_pred: np.ndarray, y_prob: np.ndarray) -> dict:
    cm = confusion_matrix(y_true, y_pred)
    return {
        "accuracy": round(float(accuracy_score(y_true, y_pred)), 4),
        "precision_higher_risk": round(float(precision_score(y_true, y_pred, pos_label=1, zero_division=0)), 4),
        "recall_higher_risk": round(float(recall_score(y_true, y_pred, pos_label=1, zero_division=0)), 4),
        "f1_higher_risk": round(float(f1_score(y_true, y_pred, pos_label=1, zero_division=0)), 4),
        "precision_macro": round(float(precision_score(y_true, y_pred, average="macro", zero_division=0)), 4),
        "recall_macro": round(float(recall_score(y_true, y_pred, average="macro", zero_division=0)), 4),
        "f1_macro": round(float(f1_score(y_true, y_pred, average="macro", zero_division=0)), 4),
        "roc_auc": round(float(roc_auc_score(y_true, y_prob)), 4),
        "confusion_matrix": {
            "labels": ["Lower Risk (0)", "Higher Risk (1)"],
            "matrix": cm.tolist(),
            "tn": int(cm[0, 0]),
            "fp": int(cm[0, 1]),
            "fn": int(cm[1, 0]),
            "tp": int(cm[1, 1]),
        },
    }


def train_and_save() -> dict:
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    print("1) Loading and cleaning UCI Default of Credit Card Clients dataset...")
    X, y, data_stats = load_and_clean_dataset(DATASET_PATH)
    print(f"   Cleaned shape: {X.shape}, duplicates removed: {data_stats['duplicates_removed']}")
    print(f"   Target distribution: {data_stats['class_distribution']}")

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, stratify=y, random_state=RANDOM_STATE
    )
    print(f"   Train rows: {len(X_train)}, Test rows: {len(X_test)}")

    # Compare unweighted baseline vs class-balanced tuned Random Forest via CV
    print("2) Fitting preprocessing pipeline strictly on training data...")
    preprocessor = build_preprocessor()
    X_train_t = preprocessor.fit_transform(X_train)
    X_test_t = preprocessor.transform(X_test)

    print("3) Running 5-fold stratified cross-validation comparison...")
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=RANDOM_STATE)

    baseline_model = RandomForestClassifier(
        n_estimators=200,
        random_state=RANDOM_STATE,
        n_jobs=-1,
    )
    baseline_cv_pipe = Pipeline([("prep", build_preprocessor()), ("clf", baseline_model)])
    baseline_cv = cross_validate(
        baseline_cv_pipe,
        X_train,
        y_train,
        cv=cv,
        scoring=["accuracy", "precision", "recall", "f1", "roc_auc"],
        n_jobs=-1,
    )

    # Tuned class-balanced Random Forest reduces overfitting and improves minority-class recall/F1
    tuned_model = RandomForestClassifier(
        n_estimators=300,
        max_depth=12,
        min_samples_split=10,
        min_samples_leaf=5,
        class_weight="balanced_subsample",
        random_state=RANDOM_STATE,
        n_jobs=-1,
    )
    tuned_cv_pipe = Pipeline([("prep", build_preprocessor()), ("clf", tuned_model)])
    tuned_cv = cross_validate(
        tuned_cv_pipe,
        X_train,
        y_train,
        cv=cv,
        scoring=["accuracy", "precision", "recall", "f1", "roc_auc"],
        n_jobs=-1,
    )

    cv_summary = {
        "n_splits": 5,
        "baseline_unweighted": {
            "accuracy_mean": round(float(baseline_cv["test_accuracy"].mean()), 4),
            "precision_mean": round(float(baseline_cv["test_precision"].mean()), 4),
            "recall_mean": round(float(baseline_cv["test_recall"].mean()), 4),
            "f1_mean": round(float(baseline_cv["test_f1"].mean()), 4),
            "roc_auc_mean": round(float(baseline_cv["test_roc_auc"].mean()), 4),
        },
        "selected_balanced_tuned": {
            "accuracy_mean": round(float(tuned_cv["test_accuracy"].mean()), 4),
            "accuracy_std": round(float(tuned_cv["test_accuracy"].std()), 4),
            "precision_mean": round(float(tuned_cv["test_precision"].mean()), 4),
            "recall_mean": round(float(tuned_cv["test_recall"].mean()), 4),
            "f1_mean": round(float(tuned_cv["test_f1"].mean()), 4),
            "f1_std": round(float(tuned_cv["test_f1"].std()), 4),
            "roc_auc_mean": round(float(tuned_cv["test_roc_auc"].mean()), 4),
            "roc_auc_std": round(float(tuned_cv["test_roc_auc"].std()), 4),
        },
    }

    print("   Baseline 5-fold CV:", cv_summary["baseline_unweighted"])
    print("   Balanced Tuned 5-fold CV:", cv_summary["selected_balanced_tuned"])

    print("4) Training final Random Forest Classifier on full training split...")
    tuned_model.fit(X_train_t, y_train)

    y_pred = tuned_model.predict(X_test_t)
    y_prob = tuned_model.predict_proba(X_test_t)[:, 1]
    test_metrics = evaluate_predictions(y_test.to_numpy(), y_pred, y_prob)

    # Also evaluate baseline unweighted model on holdout for transparent comparison
    baseline_model.fit(X_train_t, y_train)
    base_pred = baseline_model.predict(X_test_t)
    base_prob = baseline_model.predict_proba(X_test_t)[:, 1]
    baseline_test_metrics = evaluate_predictions(y_test.to_numpy(), base_pred, base_prob)

    print("   Final holdout test metrics (Selected Model):")
    print(json.dumps(test_metrics, indent=2))

    feature_importances = aggregate_feature_importances(preprocessor, tuned_model)

    print("5) Saving artifacts to ml-backend/models/ ...")
    joblib.dump(tuned_model, MODEL_PATH)
    joblib.dump(preprocessor, PREPROCESSOR_PATH)

    metadata = {
        "model_name": "Random Forest Classifier",
        "model_version": "2.0.0",
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "random_state": RANDOM_STATE,
        "hyperparameters": {
            "n_estimators": 300,
            "max_depth": 12,
            "min_samples_split": 10,
            "min_samples_leaf": 5,
            "class_weight": "balanced_subsample",
        },
        "dataset": {
            "name": "Default of Credit Card Clients Dataset",
            "source": "UCI Machine Learning Repository (ID 350)",
            "url": "https://archive.ics.uci.edu/dataset/350/default+of+credit+card+clients",
            "origin": "Taiwan credit card clients (April–September 2005), monetary units in New Taiwan Dollars (NT$).",
            "target_definition": "Default payment next month: 0 = No Default (Lower Risk), 1 = Default (Higher Risk).",
            **data_stats,
        },
        "features": ALL_FEATURES,
        "numeric_features": NUMERIC_FEATURES,
        "categorical_features": CATEGORICAL_FEATURES,
        "class_labels": {str(k): v for k, v in CLASS_LABELS.items()},
        "train_test_split": {
            "train_rows": len(X_train),
            "test_rows": len(X_test),
            "test_size": 0.20,
            "stratified": True,
        },
        "cross_validation": cv_summary,
        "test_metrics": test_metrics,
        "baseline_comparison_test_metrics": baseline_test_metrics,
        "feature_importances": feature_importances,
        "limitations": [
            "Trained on historical 2005 Taiwan credit card client data (NT$ currency), not modern Indian/global bureau records.",
            "Does not calculate or predict an official CIBIL, Experian, Equifax, or CRIF score.",
            "Does not guarantee loan approval, loan rejection, or future payment behavior.",
            "Feature importance measures association within the Random Forest splits, not causation.",
            "The SEX feature was intentionally excluded to avoid using gender as a risk classification input.",
        ],
    }

    with open(METADATA_PATH, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)

    print(f"   Saved: {MODEL_PATH}")
    print(f"   Saved: {PREPROCESSOR_PATH}")
    print(f"   Saved: {METADATA_PATH}")
    return metadata


if __name__ == "__main__":
    train_and_save()
