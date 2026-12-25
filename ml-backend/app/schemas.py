"""Pydantic request and response schemas for CreditLift Phase 2 ML API."""

from __future__ import annotations

from typing import Dict, List, Literal
from pydantic import BaseModel, Field, ConfigDict


class CreditRiskRequest(BaseModel):
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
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
                "PAY_AMT6": 10000,
            }
        }
    )

    LIMIT_BAL: float = Field(..., gt=0, le=5000000, description="Granted credit limit (> 0).")
    EDUCATION: Literal[1, 2, 3, 4] = Field(
        ...,
        description="1=Graduate School, 2=University, 3=High School, 4=Other.",
    )
    MARRIAGE: Literal[1, 2, 3] = Field(
        ...,
        description="1=Married, 2=Single, 3=Other.",
    )
    AGE: int = Field(..., ge=18, le=100, description="Cardholder age in years (18–100).")

    PAY_1: int = Field(..., ge=-2, le=8, description="Repayment status Month -1 (-2 to 8).")
    PAY_2: int = Field(..., ge=-2, le=8, description="Repayment status Month -2 (-2 to 8).")
    PAY_3: int = Field(..., ge=-2, le=8, description="Repayment status Month -3 (-2 to 8).")
    PAY_4: int = Field(..., ge=-2, le=8, description="Repayment status Month -4 (-2 to 8).")
    PAY_5: int = Field(..., ge=-2, le=8, description="Repayment status Month -5 (-2 to 8).")
    PAY_6: int = Field(..., ge=-2, le=8, description="Repayment status Month -6 (-2 to 8).")

    BILL_AMT1: float = Field(..., ge=-1000000, le=10000000, description="Bill statement Month -1.")
    BILL_AMT2: float = Field(..., ge=-1000000, le=10000000, description="Bill statement Month -2.")
    BILL_AMT3: float = Field(..., ge=-1000000, le=10000000, description="Bill statement Month -3.")
    BILL_AMT4: float = Field(..., ge=-1000000, le=10000000, description="Bill statement Month -4.")
    BILL_AMT5: float = Field(..., ge=-1000000, le=10000000, description="Bill statement Month -5.")
    BILL_AMT6: float = Field(..., ge=-1000000, le=10000000, description="Bill statement Month -6.")

    PAY_AMT1: float = Field(..., ge=0, le=10000000, description="Payment made Month -1 (>= 0).")
    PAY_AMT2: float = Field(..., ge=0, le=10000000, description="Payment made Month -2 (>= 0).")
    PAY_AMT3: float = Field(..., ge=0, le=10000000, description="Payment made Month -3 (>= 0).")
    PAY_AMT4: float = Field(..., ge=0, le=10000000, description="Payment made Month -4 (>= 0).")
    PAY_AMT5: float = Field(..., ge=0, le=10000000, description="Payment made Month -5 (>= 0).")
    PAY_AMT6: float = Field(..., ge=0, le=10000000, description="Payment made Month -6 (>= 0).")


class InputFactor(BaseModel):
    factor: str
    value: str
    tone: Literal["positive", "warning", "danger", "neutral"]
    note: str


class CreditRiskResponse(BaseModel):
    prediction: Literal["Lower Risk", "Higher Risk"]
    predicted_class: int
    probabilities: Dict[str, float]
    model: str
    model_version: str
    interpretation: str
    key_input_factors: List[InputFactor]
    recommendations: List[str]
    disclaimer: str
