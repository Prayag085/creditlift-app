
# CreditLift – Smart Credit Recovery & Financial Planning Platform

## What is CreditLift?

CreditLift is a web-based financial health platform designed to help users understand their credit situation, manage debts, plan repayments, and make smarter financial decisions.

It combines financial analysis, personalized recovery guidance, interactive planning tools, and machine learning-based credit risk assessment to support better financial habits.

## Features

- **Credit Health Dashboard** – Overview of financial health and credit-related indicators.
- **Credit Health Analyzer** – Identifies potential financial and credit health concerns.
- **Credit Utilization Optimizer** – Helps users understand and reduce credit utilization.
- **Smart Repayment Optimizer** – Supports repayment planning based on financial affordability.
- **What-If Simulator** – Explore the possible impact of different financial decisions.
- **Personalized Recovery Plan** – Provides actionable financial improvement guidance.
- **Credit Report Error Review** – Helps users identify potential credit report inaccuracies.
- **Progress Tracker** – Monitors financial progress and repayment improvements.
- **Loan Readiness Checker** – Evaluates loan affordability based on current financial obligations.
- **ML Credit Risk Analyzer** – Uses a trained Random Forest model to classify credit default risk.
- **Demo Mode** – Explore the platform using sample financial data.

## Tech Stack

**Frontend:** React, Vite, JavaScript, CSS, React Router, Recharts

**Backend:** Python, FastAPI, Uvicorn

**Machine Learning:** Scikit-learn, Pandas, Joblib

**Tools:** VS Code, Git, GitHub

## Machine Learning

CreditLift uses a trained Random Forest Classifier based on the UCI Default of Credit Card Clients dataset.

| Metric | Result |
|---|---:|
| Accuracy | 78.64% |
| ROC-AUC | 0.7664 |
| Higher-Risk Recall | 54.26% |
| Higher-Risk F1 Score | 0.5293 |

The model estimates credit default risk. It does not calculate an official CIBIL score or guarantee credit score improvement.

## Running the Project

### Frontend

```bash
npm install
npm run dev
```

### Backend

```bash
cd ml-backend
pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

Frontend: http://localhost:5173

Backend API: http://localhost:8000

API Documentation: http://localhost:8000/docs

Both frontend and backend must be running to use the ML Credit Risk Analyzer.

## Disclaimer

CreditLift is an educational and experimental financial assistance platform. It does not provide official credit scores, professional financial advice, or guaranteed credit improvement outcomes.

---

**CreditLift – Understand Your Credit. Plan Smarter. Move Forward.**
