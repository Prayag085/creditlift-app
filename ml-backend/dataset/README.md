# Dataset Documentation — UCI Default of Credit Card Clients

## Overview

| Property | Details |
|---|---|
| **Dataset Name** | Default of Credit Card Clients Dataset |
| **Source** | UCI Machine Learning Repository (Dataset ID: 350) |
| **Download / Reference URL** | https://archive.ics.uci.edu/dataset/350/default+of+credit+card+clients |
| **Raw File URL** | https://archive.ics.uci.edu/ml/machine-learning-databases/00350/default%20of%20credit%20card%20clients.xls |
| **Citation** | Yeh, I. C., & Lien, C. H. (2009). *The comparisons of data mining techniques for the predictive accuracy of probability of default of credit card clients.* Expert Systems with Applications, 36(2), 2473–2480. |
| **Raw Records** | 30,000 credit card client records (April–September 2005, Taiwan) |
| **Cleaned Records** | 29,944 unique records (56 exact duplicates removed after dropping `ID` and `SEX`) |
| **Missing Values** | 0 missing values in raw dataset |
| **Target Label** | `default payment next month` — `0` = No Default (`Lower Risk`, ~77.9%), `1` = Default (`Higher Risk`, ~22.1%) |

---

## Features Used (22 Model Inputs)

Two columns from the raw dataset are intentionally **excluded**:
- `ID` — arbitrary row identifier (not predictive).
- `SEX` — excluded as a responsible-ML fairness decision so gender is not used in credit-risk classification.

| Feature | Type | Meaning |
|---|---|---|
| `LIMIT_BAL` | Numeric | Credit limit granted (originally in New Taiwan Dollars, NT$). |
| `EDUCATION` | Categorical | `1` = Graduate School, `2` = University, `3` = High School, `4` = Other (raw codes `0, 5, 6` mapped to `4`). |
| `MARRIAGE` | Categorical | `1` = Married, `2` = Single, `3` = Other (raw code `0` mapped to `3`). |
| `AGE` | Numeric | Cardholder age in years. |
| `PAY_1` – `PAY_6` | Numeric (Ordinal) | Past 6 months repayment status (`PAY_1` renamed from raw `PAY_0` for clarity with `BILL_AMT1` / `PAY_AMT1`). `-2` = No consumption, `-1` = Paid duly, `0` = Revolving credit, `1`–`8` = Months of payment delay. |
| `BILL_AMT1` – `BILL_AMT6` | Numeric | Amount of monthly bill statement for Month -1 (most recent) through Month -6. |
| `PAY_AMT1` – `PAY_AMT6` | Numeric | Amount of previous payment made for Month -1 through Month -6. |

---

## Preprocessing Steps

1. Loaded raw Excel file (`header=1` to skip the UCI variable-code row).
2. Dropped `ID` and `SEX`.
3. Renamed `PAY_0` → `PAY_1`.
4. Consolidated undocumented category codes (`EDUCATION` `0/5/6 → 4`, `MARRIAGE` `0 → 3`).
5. Removed 56 exact duplicate rows (after dropping `ID` and `SEX`) prior to train/test splitting to prevent leakage.
6. Split 80% / 20% with `stratify=y` and `random_state=42`.
7. Fitted a scikit-learn `ColumnTransformer` strictly on the training set:
   - Numeric features: `SimpleImputer(strategy="median")` (Random Forest is scale-invariant, so raw values remain interpretable).
   - Categorical features (`EDUCATION`, `MARRIAGE`): `SimpleImputer(strategy="most_frequent")` + `OneHotEncoder(handle_unknown="ignore")`.

---

## Known Limitations

- **Historical & Regional Scope:** Data comes from Taiwan credit card clients in 2005 and uses NT$ currency amounts. Economic conditions and lending norms differ from modern markets (e.g., India/INR or US/USD).
- **Not a CIBIL Model:** This dataset has no connection to CIBIL, Experian, Equifax, or CRIF bureau data.
- **Class Imbalance:** ~77.9% of records are non-default (`0`), while ~22.1% are default (`1`). Accuracy alone is misleading because predicting `Lower Risk` for everyone would score ~77.9% accuracy while missing all higher-risk cases. CreditLift uses `class_weight="balanced_subsample"` and evaluates Precision, Recall, F1, ROC-AUC, and Confusion Matrix.
- **Correlation vs Causation:** Feature importances show which inputs were useful for tree splits—not causal proof of how changing a variable affects an official credit score.
