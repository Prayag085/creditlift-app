import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Save,
  Sparkles,
  RotateCcw,
  Trash2,
  UserCheck,
  Wallet,
  CreditCard,
  Landmark,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout.jsx';
import Card from '../components/common/Card.jsx';
import Badge from '../components/common/Badge.jsx';
import PrivacyBanner from '../components/common/PrivacyBanner.jsx';
import Modal from '../components/common/Modal.jsx';
import CreditCardFormList from '../components/forms/CreditCardFormList.jsx';
import LoanFormList from '../components/forms/LoanFormList.jsx';
import { useCredit } from '../context/CreditContext.jsx';
import { EMPTY_PROFILE, PAYMENT_HISTORY_OPTIONS } from '../data/demoData.js';
import { validateProfile } from '../utils/validation.js';
import { CURRENCY_CONFIG, formatCurrency } from '../utils/formatters.js';

export default function FinancialProfile() {
  const navigate = useNavigate();
  const {
    profile,
    isDemo,
    currency,
    updatePreferences,
    saveProfile,
    loadDemoData,
    resetDemoData,
    clearSampleData,
    resetAllData,
  } = useCredit();

  const [formData, setFormData] = useState(() => (profile ? { ...profile } : { ...EMPTY_PROFILE }));
  const [validation, setValidation] = useState({
    isValid: true,
    errors: {},
    cardErrors: {},
    loanErrors: {},
  });
  const [submittedOnce, setSubmittedOnce] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  // Sync form when demo data is loaded/reset or cleared externally
  useEffect(() => {
    setFormData(profile ? { ...profile } : { ...EMPTY_PROFILE });
    setValidation({ isValid: true, errors: {}, cardErrors: {}, loanErrors: {} });
    setSubmittedOnce(false);
  }, [profile]);

  const symbol = (CURRENCY_CONFIG[currency] || CURRENCY_CONFIG.INR).symbol;

  const updateField = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
      isDemo: false, // editing turns demo data into user-customized data
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmittedOnce(true);
    const result = validateProfile(formData);
    setValidation(result);

    if (!result.isValid) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    // Clean empty blank card placeholder if unused
    const cleanedCards = (formData.creditCards || []).filter((c) => {
      return (
        String(c.name || '').trim() !== '' ||
        String(c.limit ?? '').trim() !== '' ||
        String(c.balance ?? '').trim() !== ''
      );
    });

    const payload = {
      ...formData,
      monthlyIncome: Number(formData.monthlyIncome),
      essentialExpenses: Number(formData.essentialExpenses),
      existingEmis: formData.existingEmis === '' ? 0 : Number(formData.existingEmis),
      monthlySavingsContribution:
        formData.monthlySavingsContribution === '' ? 0 : Number(formData.monthlySavingsContribution),
      currentSavings: formData.currentSavings === '' ? 0 : Number(formData.currentSavings),
      creditScore: formData.creditScore === '' ? '' : Number(formData.creditScore),
      recentHardInquiries:
        formData.recentHardInquiries === '' ? 0 : Number(formData.recentHardInquiries),
      accountAgeMonths:
        formData.accountAgeMonths === '' ? '' : Number(formData.accountAgeMonths),
      creditCards: cleanedCards.map((c) => ({
        ...c,
        limit: Number(c.limit),
        balance: Number(c.balance),
        apr: c.apr === '' ? '' : Number(c.apr),
      })),
      loans: (formData.loans || []).map((l) => ({
        ...l,
        outstanding: Number(l.outstanding),
        emi: l.emi === '' ? 0 : Number(l.emi),
        interestRate: l.interestRate === '' ? '' : Number(l.interestRate),
      })),
      isDemo: false,
    };

    saveProfile(payload, 'Financial profile saved. Dashboard & optimizers updated.');
  };

  // Live preview of remaining budget while editing
  const liveIncome = Math.max(0, Number(formData.monthlyIncome) || 0);
  const liveExpenses = Math.max(0, Number(formData.essentialExpenses) || 0);
  const liveEmis = Math.max(0, Number(formData.existingEmis) || 0);
  const liveSavings = Math.max(0, Number(formData.monthlySavingsContribution) || 0);
  const liveRemaining = liveIncome - liveExpenses - liveEmis - liveSavings;

  return (
    <AppLayout
      title="Financial Profile"
      subtitle="Enter income, expenses, cards, and loans to power all CreditLift calculations"
    >
      <PrivacyBanner>
        <strong>Local Data Privacy:</strong> Do not enter real bank passwords, card numbers, or
        government ID numbers. Use illustrative or rounded figures—everything stays strictly in your
        browser&apos;s LocalStorage.
      </PrivacyBanner>

      {/* Demo & Data Controls Toolbar */}
      <div className="action-toolbar">
        <div className="action-group">
          <button type="button" className="btn btn-secondary btn-sm" onClick={loadDemoData}>
            <Sparkles size={14} />
            Load Demo Data
          </button>
          {isDemo && (
            <>
              <button type="button" className="btn btn-secondary btn-sm" onClick={resetDemoData}>
                <RotateCcw size={14} />
                Reset Demo Data
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={clearSampleData}>
                Clear Sample Data
              </button>
            </>
          )}
        </div>
        <div className="action-group">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 12, color: 'var(--color-text-muted)', fontWeight: 600 }}>
              Display Currency:
            </span>
            <select
              className="form-select"
              style={{ width: 'auto', padding: '5px 10px', fontSize: 12.5 }}
              value={currency}
              onChange={(e) => updatePreferences({ currency: e.target.value })}
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
            </select>
          </div>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => setConfirmResetOpen(true)}
          >
            <Trash2 size={14} />
            Reset All Data
          </button>
        </div>
      </div>

      {isDemo && (
        <div className="alert warning">
          <Sparkles size={17} className="alert-icon" />
          <div className="alert-content">
            <div className="alert-title">Viewing Illustrative Demo Profile</div>
            These sample values demonstrate all dashboards and algorithms. Edit any field and click
            &ldquo;Save Profile&rdquo; to convert this into your personal profile.
          </div>
        </div>
      )}

      {submittedOnce && !validation.isValid && (
        <div className="alert danger">
          <AlertCircle size={17} className="alert-icon" />
          <div className="alert-content">
            <div className="alert-title">Please fix the highlighted validation errors</div>
            Negative values and invalid entries are blocked to keep financial calculations accurate.
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {/* Live Budget Preview Strip */}
        {liveIncome > 0 && (
          <Card compact>
            <div className="action-toolbar">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <CheckCircle2
                  size={18}
                  style={{ color: liveRemaining >= 0 ? 'var(--color-teal-600)' : 'var(--color-red-600)' }}
                />
                <div>
                  <div style={{ fontSize: 12, color: 'var(--color-text-muted)', fontWeight: 600 }}>
                    Live Monthly Remaining Budget Preview
                  </div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: liveRemaining >= 0 ? 'var(--color-navy-900)' : 'var(--color-red-600)' }} className="tabular-nums">
                    {formatCurrency(liveRemaining, currency)} / month
                  </div>
                </div>
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--color-text-secondary)' }}>
                {formatCurrency(liveIncome, currency)} income − {formatCurrency(liveExpenses, currency)} expenses −{' '}
                {formatCurrency(liveEmis, currency)} EMIs − {formatCurrency(liveSavings, currency)} savings
              </div>
            </div>
          </Card>
        )}

        {/* Section 1: Personal Financial Info */}
        <Card
          title="Personal Financial Information"
          subtitle="Monthly cash flow figures power affordability and repayment planning."
          icon={Wallet}
        >
          <div className="form-grid">
            <div className="form-group span-2">
              <label className="form-label">
                Profile Name / Label
                <span className="form-label-hint">Optional</span>
              </label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g., My 2026 Financial Plan"
                value={formData.fullName}
                onChange={(e) => updateField('fullName', e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                Monthly Net Income
                <span className="form-label-hint">Required</span>
              </label>
              <div className="input-wrapper">
                <span className="input-prefix">{symbol}</span>
                <input
                  type="number"
                  min="0"
                  step="500"
                  className={`form-input has-prefix ${validation.errors.monthlyIncome ? 'error' : ''}`}
                  placeholder="85000"
                  value={formData.monthlyIncome}
                  onChange={(e) => updateField('monthlyIncome', e.target.value)}
                />
              </div>
              {validation.errors.monthlyIncome && (
                <span className="form-error">{validation.errors.monthlyIncome}</span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">
                Essential Monthly Expenses
                <span className="form-label-hint">Required</span>
              </label>
              <div className="input-wrapper">
                <span className="input-prefix">{symbol}</span>
                <input
                  type="number"
                  min="0"
                  step="500"
                  className={`form-input has-prefix ${validation.errors.essentialExpenses ? 'error' : ''}`}
                  placeholder="32000"
                  value={formData.essentialExpenses}
                  onChange={(e) => updateField('essentialExpenses', e.target.value)}
                />
              </div>
              <span className="form-help">Rent, groceries, utilities, transport, insurance.</span>
              {validation.errors.essentialExpenses && (
                <span className="form-error">{validation.errors.essentialExpenses}</span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Existing Monthly EMI Payments</label>
              <div className="input-wrapper">
                <span className="input-prefix">{symbol}</span>
                <input
                  type="number"
                  min="0"
                  step="100"
                  className={`form-input has-prefix ${validation.errors.existingEmis ? 'error' : ''}`}
                  placeholder="16500"
                  value={formData.existingEmis}
                  onChange={(e) => updateField('existingEmis', e.target.value)}
                />
              </div>
              <span className="form-help">Combined monthly loan installments you currently pay.</span>
              {validation.errors.existingEmis && (
                <span className="form-error">{validation.errors.existingEmis}</span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Planned Monthly Savings Contribution</label>
              <div className="input-wrapper">
                <span className="input-prefix">{symbol}</span>
                <input
                  type="number"
                  min="0"
                  step="500"
                  className={`form-input has-prefix ${validation.errors.monthlySavingsContribution ? 'error' : ''}`}
                  placeholder="8000"
                  value={formData.monthlySavingsContribution}
                  onChange={(e) => updateField('monthlySavingsContribution', e.target.value)}
                />
              </div>
              {validation.errors.monthlySavingsContribution && (
                <span className="form-error">{validation.errors.monthlySavingsContribution}</span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Current Liquid Savings Balance</label>
              <div className="input-wrapper">
                <span className="input-prefix">{symbol}</span>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  className={`form-input has-prefix ${validation.errors.currentSavings ? 'error' : ''}`}
                  placeholder="68000"
                  value={formData.currentSavings}
                  onChange={(e) => updateField('currentSavings', e.target.value)}
                />
              </div>
              <span className="form-help">Used to calculate your emergency savings buffer in months.</span>
              {validation.errors.currentSavings && (
                <span className="form-error">{validation.errors.currentSavings}</span>
              )}
            </div>
          </div>
        </Card>

        {/* Section 2: Credit Information */}
        <Card
          title="Credit Profile Details"
          subtitle="Optional score entry and behavioral credit indicators for rule-based review."
          icon={UserCheck}
        >
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">
                Current Credit Score (Manual Entry)
                <span className="form-label-hint">Optional · 300–900</span>
              </label>
              <input
                type="number"
                min="300"
                max="900"
                step="1"
                className={`form-input ${validation.errors.creditScore ? 'error' : ''}`}
                placeholder="Leave blank if unknown"
                value={formData.creditScore}
                onChange={(e) => updateField('creditScore', e.target.value)}
              />
              <span className="form-help">CreditLift never fetches or fabricates live bureau scores.</span>
              {validation.errors.creditScore && (
                <span className="form-error">{validation.errors.creditScore}</span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Payment History Status</label>
              <select
                className="form-select"
                value={formData.paymentHistory}
                onChange={(e) => updateField('paymentHistory', e.target.value)}
              >
                {PAYMENT_HISTORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Recent Hard Inquiries (Past 6–12 Months)</label>
              <input
                type="number"
                min="0"
                max="50"
                step="1"
                className={`form-input ${validation.errors.recentHardInquiries ? 'error' : ''}`}
                placeholder="0"
                value={formData.recentHardInquiries}
                onChange={(e) => updateField('recentHardInquiries', e.target.value)}
              />
              {validation.errors.recentHardInquiries && (
                <span className="form-error">{validation.errors.recentHardInquiries}</span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">
                Oldest Active Account Age (Months)
                <span className="form-label-hint">Optional</span>
              </label>
              <input
                type="number"
                min="0"
                max="720"
                step="1"
                className={`form-input ${validation.errors.accountAgeMonths ? 'error' : ''}`}
                placeholder="e.g., 36"
                value={formData.accountAgeMonths}
                onChange={(e) => updateField('accountAgeMonths', e.target.value)}
              />
              {validation.errors.accountAgeMonths && (
                <span className="form-error">{validation.errors.accountAgeMonths}</span>
              )}
            </div>
          </div>
        </Card>

        {/* Section 3: Credit Cards */}
        <Card
          title="Credit Cards & Limits"
          subtitle="Add each active credit card to measure individual and overall utilization."
          icon={CreditCard}
          headerAction={
            <Badge tone="navy">
              {(formData.creditCards || []).length}{' '}
              {(formData.creditCards || []).length === 1 ? 'card' : 'cards'}
            </Badge>
          }
        >
          <CreditCardFormList
            cards={formData.creditCards || []}
            onChange={(cards) => updateField('creditCards', cards)}
            errors={validation.cardErrors}
            currency={currency}
          />
        </Card>

        {/* Section 4: Active Loans */}
        <Card
          title="Active Loans (Secured & Unsecured)"
          subtitle="Track home, auto, personal, or education loans to evaluate total debt and credit mix."
          icon={Landmark}
          headerAction={
            <Badge tone="navy">
              {(formData.loans || []).length}{' '}
              {(formData.loans || []).length === 1 ? 'loan' : 'loans'}
            </Badge>
          }
        >
          <LoanFormList
            loans={formData.loans || []}
            onChange={(loans) => updateField('loans', loans)}
            errors={validation.loanErrors}
            currency={currency}
          />
        </Card>

        {/* Submit Actions */}
        <Card compact>
          <div className="action-toolbar">
            <span style={{ fontSize: 12.5, color: 'var(--color-text-muted)' }}>
              {profile?.updatedAt
                ? `Last saved locally: ${new Date(profile.updatedAt).toLocaleString()}`
                : 'Changes are saved locally to your browser when you click Save Profile.'}
            </span>
            <div className="action-group">
              {profile && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => navigate('/dashboard')}
                >
                  View Dashboard
                  <ArrowRight size={15} />
                </button>
              )}
              <button type="submit" className="btn btn-primary">
                <Save size={16} />
                Save Profile
              </button>
            </div>
          </div>
        </Card>
      </form>

      <Modal
        isOpen={confirmResetOpen}
        title="Reset All Local Data?"
        onClose={() => setConfirmResetOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setConfirmResetOpen(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => {
                resetAllData();
                setConfirmResetOpen(false);
              }}
            >
              Confirm Reset
            </button>
          </>
        }
      >
        <p>
          This will permanently delete your saved Financial Profile, completed recovery plan tasks,
          credit report review checklist notes, repayment selections, and monthly progress history
          from this browser&apos;s LocalStorage.
        </p>
      </Modal>
    </AppLayout>
  );
}
