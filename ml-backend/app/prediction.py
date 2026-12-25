"""Prediction execution, input factor highlights, and educational guidance."""

from __future__ import annotations

import pandas as pd

from .model_loader import ModelBundle
from .schemas import CreditRiskRequest, CreditRiskResponse, InputFactor

DISCLAIMER_TEXT = (
    "This is an educational credit-risk classification model trained on a public dataset "
    "(UCI Default of Credit Card Clients, Taiwan 2005). It does not calculate an official "
    "CIBIL score, guarantee loan approval, or predict an individual's actual credit score. "
    "Probability outputs are model estimates, not guaranteed future outcomes."
)


def _describe_pay_status(code: int) -> str:
    if code <= -2:
        return "No consumption (-2)"
    if code == -1:
        return "Paid duly (-1)"
    if code == 0:
        return "Revolving credit (0)"
    return f"Delayed {code} mo ({code})"


def _build_input_factors(payload: CreditRiskRequest) -> list[InputFactor]:
    factors: list[InputFactor] = []

    pay_statuses = [
        payload.PAY_1,
        payload.PAY_2,
        payload.PAY_3,
        payload.PAY_4,
        payload.PAY_5,
        payload.PAY_6,
    ]
    max_delay = max(pay_statuses)
    delayed_months = sum(1 for s in pay_statuses if s >= 1)

    if max_delay >= 2:
        factors.append(
            InputFactor(
                factor="Recent Repayment Delay",
                value=f"Up to {max_delay} months late ({delayed_months}/6 mos)",
                tone="danger",
                note="Multiple-month payment delays strongly align with higher-risk historical records in the training dataset.",
            )
        )
    elif max_delay == 1:
        factors.append(
            InputFactor(
                factor="Recent Repayment Delay",
                value=f"1-month delay ({delayed_months}/6 mos)",
                tone="warning",
                note="Even a single delayed cycle increases observed default frequency in historical card data.",
            )
        )
    else:
        factors.append(
            InputFactor(
                factor="6-Month Repayment Status",
                value=_describe_pay_status(payload.PAY_1),
                tone="positive",
                note="No payment delays (1+ months late) were entered across the past 6 months.",
            )
        )

    # Latest statement balance relative to credit limit
    latest_util = (payload.BILL_AMT1 / payload.LIMIT_BAL) * 100 if payload.LIMIT_BAL > 0 else 0
    if latest_util > 75:
        util_tone = "danger"
        util_note = "Most recent bill exceeds 75% of the credit limit, leaving minimal borrowing headroom."
    elif latest_util > 30:
        util_tone = "warning"
        util_note = "Most recent bill sits above the commonly cited 30% educational utilization guideline."
    else:
        util_tone = "positive"
        util_note = "Most recent bill is within the 30% educational utilization guideline."

    factors.append(
        InputFactor(
            factor="Latest Bill-to-Limit Ratio",
            value=f"{latest_util:.1f}%",
            tone=util_tone,
            note=util_note,
        )
    )

    # Average payment-to-bill ratio across months with positive bills
    total_bills = sum(
        max(0.0, b)
        for b in (
            payload.BILL_AMT1,
            payload.BILL_AMT2,
            payload.BILL_AMT3,
            payload.BILL_AMT4,
            payload.BILL_AMT5,
            payload.BILL_AMT6,
        )
    )
    total_payments = (
        payload.PAY_AMT1
        + payload.PAY_AMT2
        + payload.PAY_AMT3
        + payload.PAY_AMT4
        + payload.PAY_AMT5
        + payload.PAY_AMT6
    )
    if total_bills > 0:
        pay_ratio = (total_payments / total_bills) * 100
        factors.append(
            InputFactor(
                factor="6-Month Payment-to-Bill Ratio",
                value=f"{pay_ratio:.1f}%",
                tone="positive" if pay_ratio >= 50 else "warning" if pay_ratio >= 15 else "danger",
                note="Compares total payments entered over the past 6 months to total positive statement balances.",
            )
        )
    else:
        factors.append(
            InputFactor(
                factor="6-Month Payment-to-Bill Ratio",
                value="No positive bills",
                tone="neutral",
                note="All entered statement balances are zero or negative (credit balance).",
            )
        )

    factors.append(
        InputFactor(
            factor="Account Limit & Age",
            value=f"{payload.LIMIT_BAL:,.0f} limit · {payload.AGE} yrs",
            tone="neutral",
            note="Credit limit and age are included in the public dataset features; correlation does not prove causation.",
        )
    )

    return factors


def _build_recommendations(
    predicted_class: int, payload: CreditRiskRequest
) -> list[str]:
    recs: list[str] = []
    pay_statuses = [
        payload.PAY_1,
        payload.PAY_2,
        payload.PAY_3,
        payload.PAY_4,
        payload.PAY_5,
        payload.PAY_6,
    ]
    latest_util = (payload.BILL_AMT1 / payload.LIMIT_BAL) * 100 if payload.LIMIT_BAL > 0 else 0

    if max(pay_statuses) >= 1:
        recs.append(
            "Prioritize clearing overdue balances and enabling auto-debit to prevent additional delayed cycles."
        )
    if latest_util > 30:
        recs.append(
            "Explore the Credit Utilization Optimizer to test affordable ways to bring balances closer to the 30% educational guideline."
        )
    if predicted_class == 1:
        recs.append(
            "Use the Smart Repayment Optimizer and What-If Simulator to design a realistic monthly repayment buffer without causing a cash deficit."
        )
        recs.append(
            "Avoid taking on additional unnecessary credit lines while stabilizing current repayments."
        )
    else:
        recs.append(
            "Maintain consistent on-time payments and keep emergency savings intact to preserve resilience."
        )
        recs.append(
            "Log periodic updates in the Progress Tracker to confirm balances stay comfortable over time."
        )
    return recs


def predict_credit_risk(payload: CreditRiskRequest, bundle: ModelBundle) -> CreditRiskResponse:
    feature_order = bundle.metadata["features"]
    class_labels = bundle.metadata["class_labels"]

    row_dict = payload.model_dump()
    input_df = pd.DataFrame([row_dict], columns=feature_order)

    transformed = bundle.preprocessor.transform(input_df)
    probs = bundle.model.predict_proba(transformed)[0]
    predicted_class = int(bundle.model.predict(transformed)[0])
    predicted_label = class_labels.get(str(predicted_class), "Higher Risk" if predicted_class == 1 else "Lower Risk")

    lower_prob = round(float(probs[0]), 4)
    higher_prob = round(float(probs[1]), 4)

    if predicted_class == 1:
        interpretation = (
            f"Based on patterns learned from the historical UCI dataset, this input profile was "
            f"classified as Higher Risk (model estimate: {higher_prob * 100:.1f}% Higher Risk / "
            f"{lower_prob * 100:.1f}% Lower Risk). Note that this reflects statistical similarity "
            f"to past credit card default records—not a guaranteed future outcome."
        )
    else:
        interpretation = (
            f"Based on patterns learned from the historical UCI dataset, this input profile was "
            f"classified as Lower Risk (model estimate: {lower_prob * 100:.1f}% Lower Risk / "
            f"{higher_prob * 100:.1f}% Higher Risk). Maintaining steady repayment habits helps "
            f"sustain financial resilience."
        )

    return CreditRiskResponse(
        prediction=predicted_label,
        predicted_class=predicted_class,
        probabilities={
            "Lower Risk": lower_prob,
            "Higher Risk": higher_prob,
        },
        model=bundle.metadata.get("model_name", "Random Forest Classifier"),
        model_version=bundle.metadata.get("model_version", "2.0.0"),
        interpretation=interpretation,
        key_input_factors=_build_input_factors(payload),
        recommendations=_build_recommendations(predicted_class, payload),
        disclaimer=DISCLAIMER_TEXT,
    )
