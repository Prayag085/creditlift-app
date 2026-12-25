"""Model artifact loader for CreditLift Phase 2 ML Backend."""

from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Dict

import joblib

BASE_DIR = Path(__file__).resolve().parents[1]
MODELS_DIR = BASE_DIR / "models"
MODEL_PATH = MODELS_DIR / "random_forest_model.joblib"
PREPROCESSOR_PATH = MODELS_DIR / "preprocessing_pipeline.joblib"
METADATA_PATH = MODELS_DIR / "model_metadata.json"


@dataclass
class ModelBundle:
    model: Any
    preprocessor: Any
    metadata: Dict[str, Any]


class ModelLoader:
    """Loads the trained Random Forest model, preprocessor, and metadata once."""

    def __init__(self) -> None:
        self._bundle: ModelBundle | None = None

    def load(self) -> ModelBundle:
        if self._bundle is not None:
            return self._bundle

        missing = [p.name for p in (MODEL_PATH, PREPROCESSOR_PATH, METADATA_PATH) if not p.exists()]
        if missing:
            raise FileNotFoundError(
                f"Missing trained model artifacts ({', '.join(missing)}). "
                "Run `python ml-backend/training/train_model.py` first."
            )

        model = joblib.load(MODEL_PATH)
        preprocessor = joblib.load(PREPROCESSOR_PATH)
        with open(METADATA_PATH, "r", encoding="utf-8") as f:
            metadata = json.load(f)

        self._bundle = ModelBundle(model=model, preprocessor=preprocessor, metadata=metadata)
        return self._bundle

    @property
    def is_loaded(self) -> bool:
        return self._bundle is not None


model_loader = ModelLoader()
