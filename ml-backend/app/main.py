"""
CreditLift Phase 2 — FastAPI Machine Learning Backend

Serves predictions, model evaluation metrics, and feature importances from
the saved Random Forest Classifier trained on the UCI Default of Credit Card
Clients dataset.

Run locally:
    uvicorn app.main:app --reload --port 8000
(from inside the `ml-backend/` directory)
"""

from __future__ import annotations

import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .model_loader import model_loader
from .prediction import predict_credit_risk
from .schemas import CreditRiskRequest, CreditRiskResponse


@asynccontextmanager
async def lifespan(_: FastAPI):
    try:
        model_loader.load()
        print("CreditLift ML Backend: Random Forest model and preprocessor loaded.")
    except FileNotFoundError as exc:
        print(f"WARNING: {exc}")
    yield


app = FastAPI(
    title="CreditLift ML Credit Risk API",
    description=(
        "Educational Random Forest credit-risk classification service trained on the public "
        "UCI Default of Credit Card Clients dataset (Taiwan, 2005). "
        "Does not compute official CIBIL scores or guarantee loan approval."
    ),
    version="2.0.0",
    lifespan=lifespan,
)

# Configure CORS for local development and deployed Vercel frontend origins.
# Additional exact origins can be supplied via comma-separated ALLOWED_ORIGINS env var.
DEFAULT_LOCAL_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

extra_origins = [
    origin.strip().rstrip("/")
    for origin in os.getenv("ALLOWED_ORIGINS", "").split(",")
    if origin.strip()
]

ALLOWED_ORIGINS = list(dict.fromkeys(DEFAULT_LOCAL_ORIGINS + extra_origins))
ALLOWED_ORIGIN_REGEX = os.getenv(
    "ALLOWED_ORIGIN_REGEX",
    r"^https://([a-zA-Z0-9-]+\.)?vercel\.app$",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_origin_regex=ALLOWED_ORIGIN_REGEX,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Accept"],
)


@app.get("/", tags=["Health"])
def root():
    return {
        "service": "CreditLift ML Credit Risk API",
        "version": "2.0.0",
        "model_loaded": model_loader.is_loaded,
        "endpoints": {
            "health": "/health",
            "model_info": "/model-info",
            "predict": "POST /predict-credit-risk",
            "docs": "/docs",
        },
    }


@app.get("/health", tags=["Health"])
def health_check():
    try:
        bundle = model_loader.load()
        return {
            "status": "healthy",
            "model_loaded": True,
            "model_name": bundle.metadata.get("model_name"),
            "model_version": bundle.metadata.get("model_version"),
        }
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@app.get("/model-info", tags=["Model"])
def get_model_info():
    """Returns real computed evaluation metrics, dataset docs, and feature importances."""
    try:
        bundle = model_loader.load()
        return bundle.metadata
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to load model metadata: {exc}") from exc


@app.post("/predict-credit-risk", response_model=CreditRiskResponse, tags=["Prediction"])
def predict_risk(payload: CreditRiskRequest):
    """Classify credit repayment risk using the saved Random Forest Classifier."""
    try:
        bundle = model_loader.load()
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    try:
        return predict_credit_risk(payload, bundle)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=f"Invalid input data: {exc}") from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Prediction error: {exc}") from exc
