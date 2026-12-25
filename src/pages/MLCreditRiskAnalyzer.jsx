import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import {
  BrainCircuit,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Sparkles,
  Info,
  Loader2,
  ArrowRight,
  BarChart3,
  Database,
  ServerCrash,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout.jsx';
import Card from '../components/common/Card.jsx';
import Badge from '../components/common/Badge.jsx';
import StatCard from '../components/common/StatCard.jsx';
import PrivacyBanner from '../components/common/PrivacyBanner.jsx';
import ChartTooltip from '../components/charts/ChartTooltip.jsx';
import { useCreditMetrics } from '../hooks/useCreditMetrics.js';
import {
  IS_LOCAL_ML_API,
  ML_API_BASE_URL,
  fetchMLHealth,
  fetchMLModelInfo,
  predictCreditRiskML,
} from '../services/mlApi.js';

const EDUCATION_OPTIONS = [
  { value: 1, label: 'Graduate School (1)' },
  { value: 2, label: 'University (2)' },
  { value: 3, label: 'High School (3)' },
  { value: 4, label: 'Other / Unknown (4)' },
];

const MARRIAGE_OPTIONS = [
  { value: 1, label: 'Married (1)' },
  { value: 2, label: 'Single (2)' },
  { value: 3, label: 'Other (3)' },
];

const PAY_STATUS_OPTIONS = [
  { value: -2, label: '-2 · No consumption' },
  { value: -1, label: '-1 · Paid duly in full' },
  { value: 0, label: '0 · Revolving credit' },
  { value: 1, label: '1 · 1 month delay' },
  { value: 2, label: '2 · 2 months delay' },
  { value: 3, label: '3 · 3 months delay' },
  { value: 4, label: '4 · 4 months delay' },
  { value: 5, label: '5 · 5 months delay' },
  { value: 6, label: '6 · 6 months delay' },
  { value: 7, label: '7 · 7 months delay' },
  { value: 8, label: '8 · 8+ months delay' },
];

const LOWER_RISK_PRESET = {
  LIMIT_BAL: 200000,
  EDUCATION: 1,
  MARRIAGE: 2,
  AGE: 32,
  PAY_1: -1,
  PAY_2: -1,
  PAY_3: -1,
  PAY_4: 0,
  PAY_5: -1,
  PAY_6: -1,
  BILL_AMT1: 18500,
  BILL_AMT2: 14200,
  BILL_AMT3: 11800,
  BILL_AMT4: 22000,
  BILL_AMT5: 15000,
  BILL_AMT6: 12000,
  PAY_AMT1: 18500,
  PAY_AMT2: 14200,
  PAY_AMT3: 11800,
  PAY_AMT4: 15000,
  PAY_AMT5: 15000,
  PAY_AMT6: 12000,
};

const HIGHER_RISK_PRESET = {
  LIMIT_BAL: 50000,
  EDUCATION: 2,
  MARRIAGE: 1,
  AGE: 29,
  PAY_1: 2,
  PAY_2: 2,
  PAY_3: 2,
  PAY_4: 1,
  PAY_5: 0,
  PAY_6: 0,
  BILL_AMT1: 46800,
  BILL_AMT2: 45200,
  BILL_AMT3: 44100,
  BILL_AMT4: 42000,
  BILL_AMT5: 40500,
  BILL_AMT6: 39000,
  PAY_AMT1: 0,
  PAY_AMT2: 1500,
  PAY_AMT3: 0,
  PAY_AMT4: 1800,
  PAY_AMT5: 2000,
  PAY_AMT6: 1500,
};

const MONTHS = [1, 2, 3, 4, 5, 6];

export default function MLCreditRiskAnalyzer() {
  const { summary } = useCreditMetrics();

  const [form, setForm] = useState({ ...LOWER_RISK_PRESET });
  const [fieldErrors, setFieldErrors] = useState({});

  const [apiStatus, setApiStatus] = useState('checking'); // checking | online | offline
  const [isRetrying, setIsRetrying] = useState(false);
  const [modelInfo, setModelInfo] = useState(null);
  const [infoError, setInfoError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [predictError, setPredictError] = useState('');
  const [result, setResult] = useState(null);

  const loadBackendStatusAndInfo = useCallback(async (manualRetry = false) => {
    if (manualRetry) {
      setIsRetrying(true);
    } else {
      setApiStatus('checking');
    }
    setInfoError('');
    try {
      const health = await fetchMLHealth();
      if (health?.status !== 'healthy' || health?.model_loaded !== true) {
        throw new Error('ML backend responded, but the trained Random Forest model is not loaded.');
      }
      const info = await fetchMLModelInfo();
      setModelInfo(info);
      setPredictError('');
      setApiStatus('online');
    } catch (err) {
      setApiStatus('offline');
      setInfoError(err.message);
    } finally {
      setIsRetrying(false);
    }
  }, []);

  useEffect(() => {
    loadBackendStatusAndInfo();
  }, [loadBackendStatusAndInfo]);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const validateForm = () => {
    const errs = {};
    const limit = Number(form.LIMIT_BAL);
    if (form.LIMIT_BAL === '' || Number.isNaN(limit) || limit <= 0 || limit > 5000000) {
      errs.LIMIT_BAL = 'Enter a credit limit between 1 and 5,000,000.';
    }
    const age = Number(form.AGE);
    if (form.AGE === '' || Number.isNaN(age) || !Number.isInteger(age) || age < 18 || age > 100) {
      errs.AGE = 'Enter a whole-number age between 18 and 100.';
    }
    MONTHS.forEach((m) => {
      const billKey = `BILL_AMT${m}`;
      const payAmtKey = `PAY_AMT${m}`;
      const bVal = Number(form[billKey]);
      if (form[billKey] === '' || Number.isNaN(bVal) || bVal < -1000000 || bVal > 10000000) {
        errs[billKey] = 'Invalid bill amount';
      }
      const pVal = Number(form[payAmtKey]);
      if (form[payAmtKey] === '' || Number.isNaN(pVal) || pVal < 0 || pVal > 10000000) {
        errs[payAmtKey] = 'Must be ≥ 0';
      }
    });
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handlePredict = async (e) => {
    e?.preventDefault();
    setPredictError('');
    if (!validateForm()) return;

    const payload = {
      LIMIT_BAL: Number(form.LIMIT_BAL),
      EDUCATION: Number(form.EDUCATION),
      MARRIAGE: Number(form.MARRIAGE),
      AGE: Number(form.AGE),
    };
    MONTHS.forEach((m) => {
      payload[`PAY_${m}`] = Number(form[`PAY_${m}`]);
      payload[`BILL_AMT${m}`] = Number(form[`BILL_AMT${m}`]);
      payload[`PAY_AMT${m}`] = Number(form[`PAY_AMT${m}`]);
    });

    setSubmitting(true);
    try {
      const response = await predictCreditRiskML(payload);
      setResult(response);
      setApiStatus('online');
    } catch (err) {
      setPredictError(err.message);
      if (err.status === 503 || err.message.toLowerCase().includes('connect') || err.message.toLowerCase().includes('timed out')) {
        setApiStatus('offline');
        setInfoError(err.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const applyPreset = (preset) => {
    setForm({ ...preset });
    setFieldErrors({});
    setPredictError('');
  };

  const applyProfileLimit = () => {
    if (!summary?.hasCards) return;
    setForm((prev) => ({
      ...prev,
      LIMIT_BAL: Math.round(summary.totalCardLimit),
      BILL_AMT1: Math.round(summary.totalCardBalance),
    }));
  };

  const probChartData = result
    ? [
        {
          name: 'Lower Risk',
          probability: Number(((result.probabilities['Lower Risk'] || 0) * 100).toFixed(1)),
          fill: '#0d9488',
        },
        {
          name: 'Higher Risk',
          probability: Number(((result.probabilities['Higher Risk'] || 0) * 100).toFixed(1)),
          fill: '#dc2626',
        },
      ]
    : [];

  const featureChartData = modelInfo
    ? modelInfo.feature_importances.slice(0, 10).map((f) => ({
        name: f.label.replace(' (LIMIT_BAL)', ''),
        importance: f.importance_pct,
        description: f.description,
      }))
    : [];

  return (
    <AppLayout
      title="ML Credit Risk Analyzer"
      subtitle="Trained Random Forest Classifier served by FastAPI"
    >
      {/* Mandatory Educational Disclaimer */}
      <PrivacyBanner variant="disclaimer">
        <strong>Important Notice:</strong> This is an educational credit-risk classification model
        trained on a public dataset. It does not calculate an official CIBIL score, guarantee loan
        approval, or predict an individual&apos;s actual credit score.
      </PrivacyBanner>

      {/* Backend Connection & Model Task Banner */}
      <Card compact>
        <div className="action-toolbar" style={{ flexWrap: 'wrap', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: '1 1 320px', minWidth: 0 }}>
            <div className="stat-icon navy">
              <BrainCircuit size={20} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <strong style={{ fontSize: 14.5, color: 'var(--color-navy-900)' }}>
                  Random Forest Classifier · UCI Default of Credit Card Clients
                </strong>
                {apiStatus === 'checking' && <Badge tone="blue">Checking API…</Badge>}
                {apiStatus === 'online' && <Badge tone="green">ML Backend Online</Badge>}
                {apiStatus === 'offline' && <Badge tone="red">ML Backend Offline</Badge>}
              </div>
              <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 2 }}>
                Classification task: Predict next-month credit card repayment risk category (
                <strong>Lower Risk</strong> vs <strong>Higher Risk</strong>) using exact model
                features via <code>{ML_API_BASE_URL}/predict-credit-risk</code>.
              </div>
            </div>
          </div>

          {apiStatus === 'offline' && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => loadBackendStatusAndInfo(true)}
              disabled={isRetrying}
            >
              <RefreshCw size={14} className={isRetrying ? 'spin' : ''} />
              {isRetrying ? 'Retrying…' : 'Retry Connection'}
            </button>
          )}
        </div>
      </Card>

      {apiStatus === 'checking' && !IS_LOCAL_ML_API && (
        <div className="alert info" style={{ padding: '10px 14px' }}>
          <Loader2 size={16} className="alert-icon spin" />
          <div className="alert-content" style={{ fontSize: 12.5 }}>
            Connecting to the deployed ML backend… If the free-tier server was sleeping, the first wake-up can take up to 30–50 seconds.
          </div>
        </div>
      )}

      {apiStatus === 'offline' && (
        <div className="alert danger">
          <ServerCrash size={18} className="alert-icon" />
          <div className="alert-content">
            <div className="alert-title">FastAPI ML Backend Is Not Reachable</div>
            <p style={{ marginBottom: IS_LOCAL_ML_API ? 6 : 0 }}>{infoError}</p>
            {IS_LOCAL_ML_API && (
              <div style={{ fontSize: 12 }}>
                Start it locally from a terminal:
                <code style={{ display: 'block', marginTop: 4, background: 'rgba(255,255,255,0.6)', padding: '6px 8px', borderRadius: 6 }}>
                  cd ml-backend &amp;&amp; python -m uvicorn app.main:app --reload --port 8000
                </code>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Why Dedicated Inputs Info */}
      <div className="alert info">
        <Info size={17} className="alert-icon" />
        <div className="alert-content">
          <div className="alert-title">Why This Form Uses Dedicated Model Inputs</div>
          The public UCI dataset records <strong>6 months of sequential billing, payment, and repayment-delay history</strong> (originally in NT$). To prevent inaccurate feature mapping, this page collects the exact 22 features expected by the trained Random Forest model instead of forcing unrelated financial profile fields. Note: the raw <code>SEX</code> column was intentionally excluded from training for fairness.
        </div>
      </div>

      {/* ML Input Form */}
      <Card
        title="Model Input Features (22 Exact Fields)"
        subtitle="Enter sample values or use a preset below to test the live Random Forest API."
        headerAction={
          <div className="action-group">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => applyPreset(LOWER_RISK_PRESET)}
            >
              <Sparkles size={13} />
              Lower-Risk Example
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => applyPreset(HIGHER_RISK_PRESET)}
            >
              Higher-Risk Example
            </button>
            {summary?.hasCards && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={applyProfileLimit}
                title="Copy total card limit and latest balance as starting point"
              >
                Pre-fill Limit/Bal
              </button>
            )}
          </div>
        }
      >
        <form onSubmit={handlePredict} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Account & Demographic Inputs */}
          <div className="grid grid-4" style={{ gap: 16 }}>
            <div className="form-group">
              <label className="form-label">Credit Limit (LIMIT_BAL)</label>
              <input
                type="number"
                min="1"
                step="1000"
                className={`form-input ${fieldErrors.LIMIT_BAL ? 'error' : ''}`}
                value={form.LIMIT_BAL}
                onChange={(e) => updateField('LIMIT_BAL', e.target.value)}
              />
              <span className="form-help">Dataset unit: NT$ (same scale for bills/pays)</span>
              {fieldErrors.LIMIT_BAL && <span className="form-error">{fieldErrors.LIMIT_BAL}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Age (Years)</label>
              <input
                type="number"
                min="18"
                max="100"
                step="1"
                className={`form-input ${fieldErrors.AGE ? 'error' : ''}`}
                value={form.AGE}
                onChange={(e) => updateField('AGE', e.target.value)}
              />
              {fieldErrors.AGE && <span className="form-error">{fieldErrors.AGE}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Education Level</label>
              <select
                className="form-select"
                value={form.EDUCATION}
                onChange={(e) => updateField('EDUCATION', Number(e.target.value))}
              >
                {EDUCATION_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Marital Status</label>
              <select
                className="form-select"
                value={form.MARRIAGE}
                onChange={(e) => updateField('MARRIAGE', Number(e.target.value))}
              >
                {MARRIAGE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* 6-Month Sequential Billing & Repayment History Table */}
          <div>
            <div className="form-section-title">
              Past 6 Months Repayment Status, Bill Statements &amp; Payments
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Month Window</th>
                    <th>Repayment Status (PAY_1–PAY_6)</th>
                    <th className="num">Bill Statement (BILL_AMT)</th>
                    <th className="num">Payment Made (PAY_AMT)</th>
                  </tr>
                </thead>
                <tbody>
                  {MONTHS.map((m) => {
                    const payKey = `PAY_${m}`;
                    const billKey = `BILL_AMT${m}`;
                    const amtKey = `PAY_AMT${m}`;
                    return (
                      <tr key={m}>
                        <td className="font-semibold text-navy" style={{ whiteSpace: 'nowrap' }}>
                          Month -{m} {m === 1 && <Badge tone="blue">Most Recent</Badge>}
                        </td>
                        <td style={{ minWidth: 210 }}>
                          <select
                            className="form-select"
                            value={form[payKey]}
                            onChange={(e) => updateField(payKey, Number(e.target.value))}
                          >
                            {PAY_STATUS_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                          </select>
                        </td>
                        <td style={{ minWidth: 150 }}>
                          <input
                            type="number"
                            step="100"
                            className={`form-input ${fieldErrors[billKey] ? 'error' : ''}`}
                            value={form[billKey]}
                            onChange={(e) => updateField(billKey, e.target.value)}
                          />
                          {fieldErrors[billKey] && <span className="form-error">{fieldErrors[billKey]}</span>}
                        </td>
                        <td style={{ minWidth: 150 }}>
                          <input
                            type="number"
                            min="0"
                            step="100"
                            className={`form-input ${fieldErrors[amtKey] ? 'error' : ''}`}
                            value={form[amtKey]}
                            onChange={(e) => updateField(amtKey, e.target.value)}
                          />
                          {fieldErrors[amtKey] && <span className="form-error">{fieldErrors[amtKey]}</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {predictError && (
            <div className="alert danger">
              <AlertTriangle size={17} className="alert-icon" />
              <div className="alert-content" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <span>{predictError}</span>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handlePredict}>
                  Retry Prediction
                </button>
              </div>
            </div>
          )}

          <div className="action-toolbar">
            <span style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
              Submitting calls the live FastAPI Random Forest model (<code>POST /predict-credit-risk</code>).
            </span>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="spin" />
                  Running Model…
                </>
              ) : (
                <>
                  <BrainCircuit size={16} />
                  Predict Credit Risk
                </>
              )}
            </button>
          </div>
        </form>
      </Card>

      {/* Prediction Result Dashboard */}
      {result && (
        <div className="grid grid-2-1 fade-in">
          <Card
            title="ML Classification Result"
            subtitle={`${result.model} · v${result.model_version}`}
            headerAction={
              <Badge
                tone={result.predicted_class === 1 ? 'red' : 'teal'}
                icon={result.predicted_class === 1 ? XCircle : CheckCircle2}
              >
                {result.prediction}
              </Badge>
            }
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div
                style={{
                  padding: 18,
                  borderRadius: 'var(--radius-lg)',
                  background: result.predicted_class === 1 ? 'var(--color-red-50)' : 'var(--color-teal-50)',
                  border: `1px solid ${result.predicted_class === 1 ? 'var(--color-red-100)' : 'var(--color-teal-100)'}`,
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: result.predicted_class === 1 ? 'var(--color-red-700)' : 'var(--color-teal-700)' }}>
                  Predicted Repayment Risk Category
                </div>
                <div style={{ fontSize: 28, fontWeight: 800, color: result.predicted_class === 1 ? 'var(--color-red-700)' : 'var(--color-teal-700)', margin: '4px 0 8px' }}>
                  {result.prediction}
                </div>
                <p style={{ fontSize: 13.5, color: 'var(--color-text-primary)', lineHeight: 1.55 }}>
                  {result.interpretation}
                </p>
              </div>

              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--color-navy-900)', marginBottom: 10 }}>
                  Observed Input Factors
                </div>
                <div className="grid grid-2" style={{ gap: 10 }}>
                  {result.key_input_factors.map((f) => (
                    <div key={f.factor} className="dynamic-item-card" style={{ padding: 12, gap: 4 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-navy-900)' }}>{f.factor}</span>
                        <Badge tone={f.tone === 'danger' ? 'red' : f.tone === 'warning' ? 'amber' : f.tone === 'positive' ? 'teal' : 'neutral'}>
                          {f.value}
                        </Badge>
                      </div>
                      <span style={{ fontSize: 11.8, color: 'var(--color-text-secondary)' }}>{f.note}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--color-navy-900)', marginBottom: 8 }}>
                  General Financial Next Steps
                </div>
                <ul style={{ margin: '0 0 0 18px', padding: 0, fontSize: 13, color: 'var(--color-text-secondary)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {result.recommendations.map((rec, i) => (
                    <li key={i}>{rec}</li>
                  ))}
                </ul>
                <div className="action-group" style={{ marginTop: 12 }}>
                  <Link to="/utilization" className="btn btn-secondary btn-sm">
                    Utilization Optimizer <ArrowRight size={13} />
                  </Link>
                  <Link to="/repayment" className="btn btn-secondary btn-sm">
                    Repayment Optimizer <ArrowRight size={13} />
                  </Link>
                </div>
              </div>
            </div>
          </Card>

          <Card
            title="Model Probability Estimates"
            subtitle="Statistical class probabilities—not guaranteed future outcomes."
          >
            <div className="chart-container sm" style={{ height: 210 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={probChartData} layout="vertical" margin={{ top: 8, right: 20, left: 10, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                  <XAxis type="number" unit="%" domain={[0, 100]} tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis type="category" dataKey="name" width={88} tick={{ fontSize: 12, fill: '#0f172a', fontWeight: 600 }} />
                  <Tooltip content={<ChartTooltip valueType="percent" />} />
                  <Bar dataKey="probability" name="Model Estimate" radius={[0, 6, 6, 0]} maxBarSize={36}>
                    {probChartData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div style={{ marginTop: 12, fontSize: 12, color: 'var(--color-text-muted)', lineHeight: 1.5 }}>
              {result.disclaimer}
            </div>
          </Card>
        </div>
      )}

      {/* Explainability & Real Evaluation Metrics Section */}
      {modelInfo && (
        <>
          <Card
            title="Model Evaluation Results (Real Holdout Test Set)"
            subtitle={`Evaluated on ${modelInfo.train_test_split.test_rows.toLocaleString()} stratified holdout records from ${modelInfo.dataset.cleaned_rows.toLocaleString()} cleaned samples.`}
            icon={BarChart3}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div className="grid grid-4">
                <StatCard
                  label="Accuracy"
                  value={`${(modelInfo.test_metrics.accuracy * 100).toFixed(1)}%`}
                  subtext={`5-fold CV: ${(modelInfo.cross_validation.selected_balanced_tuned.accuracy_mean * 100).toFixed(1)}%`}
                  iconTone="navy"
                />
                <StatCard
                  label="ROC-AUC"
                  value={modelInfo.test_metrics.roc_auc.toFixed(3)}
                  subtext={`5-fold CV: ${modelInfo.cross_validation.selected_balanced_tuned.roc_auc_mean.toFixed(3)}`}
                  iconTone="teal"
                  badgeText="Ranking Metric"
                  badgeTone="teal"
                />
                <StatCard
                  label="Recall (Higher Risk)"
                  value={`${(modelInfo.test_metrics.recall_higher_risk * 100).toFixed(1)}%`}
                  subtext="Share of actual defaults caught"
                  iconTone="amber"
                />
                <StatCard
                  label="F1 Score (Higher Risk)"
                  value={modelInfo.test_metrics.f1_higher_risk.toFixed(3)}
                  subtext={`Precision: ${(modelInfo.test_metrics.precision_higher_risk * 100).toFixed(1)}%`}
                  iconTone="blue"
                />
              </div>

              <div className="alert warning" style={{ padding: '11px 14px' }}>
                <AlertTriangle size={16} className="alert-icon" />
                <div className="alert-content" style={{ fontSize: 12.5 }}>
                  <strong>Why Accuracy Alone Can Be Misleading:</strong> The dataset is imbalanced (
                  {(100 - modelInfo.dataset.class_distribution.higher_risk_pct).toFixed(1)}% Lower Risk vs{' '}
                  {modelInfo.dataset.class_distribution.higher_risk_pct.toFixed(1)}% Higher Risk). A naive
                  model predicting &ldquo;Lower Risk&rdquo; for everyone would get ~
                  {(100 - modelInfo.dataset.class_distribution.higher_risk_pct).toFixed(1)}% accuracy while
                  missing every Higher Risk record. Therefore, we used{' '}
                  <code>class_weight=&quot;balanced_subsample&quot;</code>—raising Higher-Risk Recall from{' '}
                  <strong>{(modelInfo.baseline_comparison_test_metrics.recall_higher_risk * 100).toFixed(1)}%</strong>{' '}
                  (unweighted baseline) to{' '}
                  <strong>{(modelInfo.test_metrics.recall_higher_risk * 100).toFixed(1)}%</strong> and F1 from{' '}
                  <strong>{modelInfo.baseline_comparison_test_metrics.f1_higher_risk.toFixed(3)}</strong> to{' '}
                  <strong>{modelInfo.test_metrics.f1_higher_risk.toFixed(3)}</strong>.
                </div>
              </div>

              <div className="grid grid-2">
                <div>
                  <h4 style={{ fontSize: 13.5, marginBottom: 10, color: 'var(--color-navy-900)' }}>
                    Holdout Confusion Matrix ({modelInfo.train_test_split.test_rows.toLocaleString()} records)
                  </h4>
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Actual \ Predicted</th>
                          <th className="num">Predicted Lower Risk</th>
                          <th className="num">Predicted Higher Risk</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td className="font-semibold">Actual Lower Risk (0)</td>
                          <td className="num" style={{ background: 'var(--color-teal-50)', fontWeight: 700, color: 'var(--color-teal-700)' }}>
                            {modelInfo.test_metrics.confusion_matrix.tn.toLocaleString()} (TN)
                          </td>
                          <td className="num">
                            {modelInfo.test_metrics.confusion_matrix.fp.toLocaleString()} (FP)
                          </td>
                        </tr>
                        <tr>
                          <td className="font-semibold">Actual Higher Risk (1)</td>
                          <td className="num">
                            {modelInfo.test_metrics.confusion_matrix.fn.toLocaleString()} (FN)
                          </td>
                          <td className="num" style={{ background: 'var(--color-blue-50)', fontWeight: 700, color: 'var(--color-blue-700)' }}>
                            {modelInfo.test_metrics.confusion_matrix.tp.toLocaleString()} (TP)
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <div>
                  <h4 style={{ fontSize: 13.5, marginBottom: 10, color: 'var(--color-navy-900)' }}>
                    Baseline vs Selected Model (Holdout Test)
                  </h4>
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Metric</th>
                          <th className="num">Unweighted RF</th>
                          <th className="num">Balanced Tuned RF</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td>Accuracy</td>
                          <td className="num">{(modelInfo.baseline_comparison_test_metrics.accuracy * 100).toFixed(1)}%</td>
                          <td className="num font-semibold">{(modelInfo.test_metrics.accuracy * 100).toFixed(1)}%</td>
                        </tr>
                        <tr>
                          <td>Precision (Higher Risk)</td>
                          <td className="num">{(modelInfo.baseline_comparison_test_metrics.precision_higher_risk * 100).toFixed(1)}%</td>
                          <td className="num font-semibold">{(modelInfo.test_metrics.precision_higher_risk * 100).toFixed(1)}%</td>
                        </tr>
                        <tr>
                          <td>Recall (Higher Risk)</td>
                          <td className="num">{(modelInfo.baseline_comparison_test_metrics.recall_higher_risk * 100).toFixed(1)}%</td>
                          <td className="num font-semibold text-teal">{(modelInfo.test_metrics.recall_higher_risk * 100).toFixed(1)}%</td>
                        </tr>
                        <tr>
                          <td>F1 (Higher Risk)</td>
                          <td className="num">{modelInfo.baseline_comparison_test_metrics.f1_higher_risk.toFixed(3)}</td>
                          <td className="num font-semibold text-teal">{modelInfo.test_metrics.f1_higher_risk.toFixed(3)}</td>
                        </tr>
                        <tr>
                          <td>ROC-AUC</td>
                          <td className="num">{modelInfo.baseline_comparison_test_metrics.roc_auc.toFixed(3)}</td>
                          <td className="num font-semibold text-teal">{modelInfo.test_metrics.roc_auc.toFixed(3)}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </Card>

          {/* Feature Importance Explainability */}
          <Card
            title="Explainability: Top 10 Influential Model Features"
            subtitle="Relative Gini importance aggregated across Random Forest decision trees."
            icon={Database}
          >
            <div className="grid grid-2" style={{ alignItems: 'start' }}>
              <div className="chart-container lg">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={featureChartData}
                    layout="vertical"
                    margin={{ top: 6, right: 20, left: 20, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                    <XAxis type="number" unit="%" tick={{ fontSize: 11.5, fill: '#475569' }} />
                    <YAxis type="category" dataKey="name" width={165} tick={{ fontSize: 11, fill: '#0f172a' }} />
                    <Tooltip content={<ChartTooltip valueType="percent" />} />
                    <Bar dataKey="importance" name="Relative Importance" fill="#0d9488" radius={[0, 5, 5, 0]} maxBarSize={22} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="alert neutral" style={{ padding: '10px 13px', fontSize: 12.5 }}>
                  <Info size={15} className="alert-icon" />
                  <div>
                    <strong>Correlation ≠ Causation:</strong> Feature importance shows which inputs
                    most reduced impurity inside the trained Random Forest splits. It does{' '}
                    <strong>not</strong> prove a direct causal effect on official credit bureau scores.
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {modelInfo.feature_importances.slice(0, 5).map((item) => (
                    <div key={item.feature} className="dynamic-item-card" style={{ padding: 10, gap: 2 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
                        <strong className="text-navy">{item.label}</strong>
                        <span className="font-semibold text-teal tabular-nums">{item.importance_pct.toFixed(2)}%</span>
                      </div>
                      <span style={{ fontSize: 11.8, color: 'var(--color-text-secondary)' }}>
                        {item.description}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          {/* Dataset & Model Limitations */}
          <Card
            title="Dataset Documentation & Known Limitations"
            subtitle={`${modelInfo.dataset.name} · ${modelInfo.dataset.source}`}
          >
            <ul style={{ margin: '0 0 12px 18px', padding: 0, fontSize: 13, color: 'var(--color-text-secondary)', display: 'flex', flexDirection: 'column', gap: 6 }}>
              {modelInfo.limitations.map((lim, i) => (
                <li key={i}>{lim}</li>
              ))}
            </ul>
            <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
              Source:{' '}
              <a
                href={modelInfo.dataset.url}
                target="_blank"
                rel="noreferrer"
                style={{ color: 'var(--color-blue-700)', textDecoration: 'underline' }}
              >
                {modelInfo.dataset.url}
              </a>
            </div>
          </Card>
        </>
      )}
    </AppLayout>
  );
}
