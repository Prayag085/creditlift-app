"""
CreditLift Phase 2 — Model Evaluation & Visualization Script

Loads the saved Random Forest model + preprocessing pipeline, verifies holdout
test evaluation metrics, prints a classification report, and generates PNG charts
for documentation / technical interview presentations:
- ml-backend/models/confusion_matrix.png
- ml-backend/models/feature_importance.png
"""

from __future__ import annotations

import json
from pathlib import Path

import joblib
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from sklearn.metrics import classification_report, confusion_matrix
from sklearn.model_selection import train_test_split

from train_model import (
    DATASET_PATH,
    METADATA_PATH,
    MODELS_DIR,
    MODEL_PATH,
    PREPROCESSOR_PATH,
    RANDOM_STATE,
    evaluate_predictions,
    load_and_clean_dataset,
)


def main() -> None:
    if not MODEL_PATH.exists() or not PREPROCESSOR_PATH.exists():
        raise FileNotFoundError("Trained model artifacts not found. Run train_model.py first.")

    print("Loading saved model, preprocessor, and cleaned dataset...")
    model = joblib.load(MODEL_PATH)
    preprocessor = joblib.load(PREPROCESSOR_PATH)
    X, y, _ = load_and_clean_dataset(DATASET_PATH)

    _, X_test, _, y_test = train_test_split(
        X, y, test_size=0.20, stratify=y, random_state=RANDOM_STATE
    )

    X_test_t = preprocessor.transform(X_test)
    y_pred = model.predict(X_test_t)
    y_prob = model.predict_proba(X_test_t)[:, 1]

    metrics = evaluate_predictions(y_test.to_numpy(), y_pred, y_prob)
    print("\nHoldout Test Set Classification Report:")
    print(classification_report(y_test, y_pred, target_names=["Lower Risk (0)", "Higher Risk (1)"]))
    print("Metrics summary:")
    print(json.dumps(metrics, indent=2))

    # Plot Confusion Matrix
    cm = confusion_matrix(y_test, y_pred)
    fig, ax = plt.subplots(figsize=(6, 5))
    im = ax.imshow(cm, interpolation="nearest", cmap=plt.cm.Blues)
    ax.figure.colorbar(im, ax=ax)
    classes = ["Lower Risk (0)", "Higher Risk (1)"]
    ax.set(
        xticks=np.arange(cm.shape[1]),
        yticks=np.arange(cm.shape[0]),
        xticklabels=classes,
        yticklabels=classes,
        ylabel="Actual Class",
        xlabel="Predicted Class",
        title="Random Forest Confusion Matrix (Holdout Test Set)",
    )
    thresh = cm.max() / 2.0
    for i in range(cm.shape[0]):
        for j in range(cm.shape[1]):
            ax.text(
                j,
                i,
                format(cm[i, j], "d"),
                ha="center",
                va="center",
                color="white" if cm[i, j] > thresh else "#0f172a",
                fontsize=13,
                fontweight="bold",
            )
    fig.tight_layout()
    cm_path = MODELS_DIR / "confusion_matrix.png"
    fig.savefig(cm_path, dpi=150)
    plt.close(fig)

    # Plot Top 15 Feature Importances from metadata
    with open(METADATA_PATH, "r", encoding="utf-8") as f:
        metadata = json.load(f)

    top_features = metadata["feature_importances"][:15][::-1]
    labels = [item["label"] for item in top_features]
    values = [item["importance_pct"] for item in top_features]

    fig, ax = plt.subplots(figsize=(9, 6))
    bars = ax.barh(labels, values, color="#0d9488")
    ax.set_xlabel("Relative Importance (%)")
    ax.set_title("Random Forest — Top 15 Influential Model Features")
    for bar, val in zip(bars, values):
        ax.text(
            bar.get_width() + 0.25,
            bar.get_y() + bar.get_height() / 2,
            f"{val:.2f}%",
            va="center",
            fontsize=9,
            color="#0f172a",
        )
    ax.set_xlim(0, max(values) * 1.18)
    fig.tight_layout()
    fi_path = MODELS_DIR / "feature_importance.png"
    fig.savefig(fi_path, dpi=150)
    plt.close(fig)

    print(f"\nSaved charts:\n - {cm_path}\n - {fi_path}")


if __name__ == "__main__":
    main()
