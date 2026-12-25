import React, { useState, useMemo } from 'react';
import { Landmark, CheckCircle2, AlertTriangle, XCircle, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout.jsx';
import Card from '../components/common/Card.jsx';
import Badge from '../components/common/Badge.jsx';
import StatCard from '../components/common/StatCard.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import PrivacyBanner from '../components/common/PrivacyBanner.jsx';
import { useCredit } from '../context/CreditContext.jsx';
import { useCreditMetrics } from '../hooks/useCreditMetrics.js';
import { evaluateLoanReadiness } from '../utils/loanReadiness.js';
import { CURRENCY_CONFIG, formatCurrency, formatPercent } from '../utils/formatters.js';

export default function LoanReadiness() {
  const { hasProfile, currency } = useCredit();
  const { summary } = useCreditMetrics();
  const [prospectiveEmi, setProspectiveEmi] = useState(0);

  const readiness = useMemo(
    () => (summary ? evaluateLoanReadiness(summary, prospectiveEmi, currency) : null),
    [summary, prospectiveEmi, currency]
  );

  if (!hasProfile || !summary || !readiness) {
    return (
      <AppLayout
        title="Loan Readiness Checker"
        subtitle="Educational check of affordability, DTI, utilization, and credit habits before applying"
      >
        <EmptyState />
      </AppLayout>
    );
  }

  const symbol = (CURRENCY_CONFIG[currency] || CURRENCY_CONFIG.INR).symbol;
  const StatusIcon =
    readiness.overallTone === 'green'
      ? CheckCircle2
      : readiness.overallTone === 'amber'
        ? AlertTriangle
        : XCircle;

  return (
    <AppLayout
      title="Loan Readiness Checker"
      subtitle="Educational preparedness check before submitting a new loan application"
    >
      <PrivacyBanner variant="disclaimer">
        <strong>Educational Disclaimer:</strong> This checker evaluates general personal-finance
        readiness indicators only. It does <strong>not</strong> guarantee loan approval, predict a
        bank&apos;s underwriting decision, or replace lender eligibility checks.
      </PrivacyBanner>

      {/* Overall Readiness Banner */}
      <Card>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, maxWidth: 680 }}>
            <div className={`stat-icon ${readiness.overallTone}`} style={{ width: 48, height: 48 }}>
              <StatusIcon size={24} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <h2 style={{ fontSize: 20, color: 'var(--color-navy-900)' }}>
                  {readiness.overallStatus}
                </h2>
                <Badge tone={readiness.overallTone}>Educational Indicator</Badge>
              </div>
              <p style={{ fontSize: 13.5, color: 'var(--color-text-secondary)', marginTop: 4, lineHeight: 1.55 }}>
                {readiness.overallSummary}
              </p>
            </div>
          </div>
          <Link to="/repayment" className="btn btn-secondary btn-sm">
            Optimize Existing Debt
            <ArrowRight size={14} />
          </Link>
        </div>
      </Card>

      {/* Prospective EMI Stress Tester */}
      <Card
        title="Stress-Test a Prospective New Loan EMI (Optional)"
        subtitle="See how adding an extra monthly loan EMI shifts your debt-to-income ratio and remaining cash."
        icon={Landmark}
      >
        <div className="grid grid-2" style={{ alignItems: 'center' }}>
          <div className="form-group">
            <label className="form-label">
              Estimated Prospective Monthly EMI
              <span className="form-label-hint">Leave 0 for current readiness</span>
            </label>
            <div className="input-wrapper">
              <span className="input-prefix">{symbol}</span>
              <input
                type="number"
                min="0"
                step="500"
                className="form-input has-prefix"
                value={prospectiveEmi}
                onChange={(e) => setProspectiveEmi(Math.max(0, Number(e.target.value) || 0))}
              />
            </div>
            <input
              type="range"
              className="range-slider"
              min="0"
              max={Math.max(Math.round(summary.income * 0.6), 20000)}
              step="500"
              value={Math.min(Math.max(Math.round(summary.income * 0.6), 20000), prospectiveEmi)}
              onChange={(e) => setProspectiveEmi(Number(e.target.value))}
              style={{ marginTop: 8 }}
            />
          </div>

          <div className="grid grid-2" style={{ gap: 12 }}>
            <StatCard
              label="Projected DTI Ratio"
              value={formatPercent(readiness.projectedDti)}
              subtext={`Total EMIs: ${formatCurrency(readiness.projectedTotalEmis, currency)}`}
              badgeText={readiness.projectedDti <= 36 ? 'Comfortable' : readiness.projectedDti <= 45 ? 'Stretched' : 'Heavy'}
              badgeTone={readiness.projectedDti <= 36 ? 'green' : readiness.projectedDti <= 45 ? 'amber' : 'red'}
            />
            <StatCard
              label="Post-EMI Cash Left"
              value={formatCurrency(readiness.projectedRemainingCash, currency)}
              subtext="After essentials & savings"
              badgeText={readiness.projectedRemainingCash < 0 ? 'Deficit' : readiness.projectedRemainingCash < summary.income * 0.1 ? 'Tight' : 'Healthy'}
              badgeTone={readiness.projectedRemainingCash < 0 ? 'red' : readiness.projectedRemainingCash < summary.income * 0.1 ? 'amber' : 'green'}
            />
          </div>
        </div>
      </Card>

      {/* Readiness Factor Breakdown */}
      <div className="grid grid-3">
        {readiness.factors.map((factor) => (
          <Card key={factor.id} compact hover>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--color-text-secondary)' }}>
                {factor.label}
              </span>
              <Badge tone={factor.tone}>{factor.status}</Badge>
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--color-navy-900)', marginBottom: 6 }} className="tabular-nums">
              {factor.value}
            </div>
            <p style={{ fontSize: 12.5, color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>
              {factor.note}
            </p>
          </Card>
        ))}
      </div>

      {/* Concerns & Preparation Steps */}
      <div className="grid grid-2">
        <Card title="Potential Concerns to Address" subtitle="Areas lenders commonly scrutinize carefully.">
          {readiness.concerns.length === 0 ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--color-green-700)', fontSize: 13.5 }}>
              <CheckCircle2 size={18} />
              <span>No major readiness red flags detected under these educational checks.</span>
            </div>
          ) : (
            <ul style={{ margin: '0 0 0 18px', padding: 0, display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13.5, color: 'var(--color-text-primary)' }}>
              {readiness.concerns.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Suggested Preparation Steps" subtitle="Actionable checklist before submitting any loan application.">
          <ol style={{ margin: '0 0 0 18px', padding: 0, display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13.5, color: 'var(--color-text-secondary)' }}>
            {readiness.prepSteps.map((step, i) => (
              <li key={i} style={{ lineHeight: 1.5 }}>{step}</li>
            ))}
          </ol>
        </Card>
      </div>
    </AppLayout>
  );
}
