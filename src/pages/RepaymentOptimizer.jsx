import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Wallet, AlertTriangle, CheckCircle2, ShieldAlert, SlidersHorizontal } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout.jsx';
import Card from '../components/common/Card.jsx';
import StatCard from '../components/common/StatCard.jsx';
import Badge from '../components/common/Badge.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import PrivacyBanner from '../components/common/PrivacyBanner.jsx';
import ChartTooltip from '../components/charts/ChartTooltip.jsx';
import { useCredit } from '../context/CreditContext.jsx';
import { useCreditMetrics } from '../hooks/useCreditMetrics.js';
import { CURRENCY_CONFIG, formatCurrency, formatPercent } from '../utils/formatters.js';

export default function RepaymentOptimizer() {
  const { hasProfile, currency, repaymentState, updateRepaymentState } = useCredit();
  const { summary, repaymentPlans } = useCreditMetrics();

  if (!hasProfile || !summary || !repaymentPlans) {
    return (
      <AppLayout
        title="Smart Repayment Optimizer"
        subtitle="Compare affordable repayment strategies grounded in your real monthly budget"
      >
        <EmptyState />
      </AppLayout>
    );
  }

  const symbol = (CURRENCY_CONFIG[currency] || CURRENCY_CONFIG.INR).symbol;
  const { availableBudget, suggestedRecommended, plans, customPlan } = repaymentPlans;
  const selectedId = repaymentState.selectedPlanId || 'balanced';
  const sliderMax = Math.max(
    Math.ceil(Math.max(availableBudget * 1.35, summary.totalCardBalance > 0 ? Math.min(summary.totalCardBalance, availableBudget * 1.35) : 0, 10000) / 500) * 500,
    5000
  );

  const activePlan =
    selectedId === 'custom'
      ? customPlan
      : plans.find((p) => p.id === selectedId) || plans[1];

  const chartData = [...plans, customPlan].map((plan) => ({
    name: plan.name.replace(' Plan', ''),
    'Extra Repayment': plan.additionalRepayment,
    'Remaining Cash': Math.max(0, plan.remainingMonthlyCash),
    '6-Mo Debt Reduction': plan.estimatedDebtReduction6Mo,
  }));

  const handleSelectPlan = (plan) => {
    updateRepaymentState({
      selectedPlanId: plan.id,
      customAmount: plan.additionalRepayment,
    });
  };

  return (
    <AppLayout
      title="Smart Repayment Optimizer"
      subtitle="Income − Essential Expenses − Existing EMIs − Planned Savings Contribution"
    >
      {/* Budget Breakdown */}
      <div className="grid grid-4">
        <StatCard
          label="Estimated Remaining Budget"
          value={formatCurrency(availableBudget, currency)}
          subtext="Before any extra debt repayment"
          icon={Wallet}
          iconTone={availableBudget <= 0 ? 'red' : 'navy'}
          badgeText={availableBudget <= 0 ? 'Deficit' : 'Free Cash'}
          badgeTone={availableBudget <= 0 ? 'red' : 'teal'}
        />
        <StatCard
          label="Suggested Balanced Target"
          value={formatCurrency(suggestedRecommended, currency)}
          subtext="50% of remaining budget"
          icon={CheckCircle2}
          iconTone="teal"
        />
        <StatCard
          label="Active Plan Extra Pay"
          value={formatCurrency(activePlan.additionalRepayment, currency)}
          subtext={activePlan.name}
          icon={SlidersHorizontal}
          iconTone={activePlan.isAffordable ? 'blue' : 'red'}
          badgeText={activePlan.affordabilityStatus}
          badgeTone={activePlan.affordabilityTone}
        />
        <StatCard
          label="Remaining Cash After Plan"
          value={formatCurrency(activePlan.remainingMonthlyCash, currency)}
          subtext="Monthly safety margin"
          icon={ShieldAlert}
          iconTone={activePlan.remainingMonthlyCash < 0 ? 'red' : activePlan.remainingMonthlyCash < activePlan.minSafetyBuffer ? 'amber' : 'green'}
        />
      </div>

      {/* Budget Formula Strip */}
      <Card compact>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center', justifyContent: 'space-between', fontSize: 13 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <Badge tone="green">Income: {formatCurrency(summary.income, currency)}</Badge>
            <span>−</span>
            <Badge tone="neutral">Expenses: {formatCurrency(summary.expenses, currency)}</Badge>
            <span>−</span>
            <Badge tone="navy">EMIs: {formatCurrency(summary.effectiveMonthlyEmis, currency)}</Badge>
            <span>−</span>
            <Badge tone="teal">Savings: {formatCurrency(summary.savingsContribution, currency)}</Badge>
            <span>=</span>
            <Badge tone={availableBudget < 0 ? 'red' : 'blue'}>
              Remaining: {formatCurrency(availableBudget, currency)}
            </Badge>
          </div>
          <span style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
            We never recommend spending 100% of remaining cash.
          </span>
        </div>
      </Card>

      {/* Safety Warnings */}
      {availableBudget <= 0 && (
        <div className="alert danger">
          <AlertTriangle size={18} className="alert-icon" />
          <div className="alert-content">
            <div className="alert-title">Monthly Budget Deficit Detected</div>
            Your essential expenses, EMIs, and planned savings exceed or consume 100% of your
            monthly income. Additional debt repayments are <strong>not affordable</strong> until
            you reduce expenses or adjust savings in the What-If Simulator.
          </div>
        </div>
      )}

      {activePlan.safetyWarning && availableBudget > 0 && (
        <div className={`alert ${activePlan.isAffordable ? 'warning' : 'danger'}`}>
          <AlertTriangle size={18} className="alert-icon" />
          <div className="alert-content">
            <div className="alert-title">
              {activePlan.isAffordable ? 'Financial Cushion Warning' : 'Unaffordable Repayment Warning'}
            </div>
            {activePlan.safetyWarning}
          </div>
        </div>
      )}

      {/* Three Strategy Comparison Cards */}
      <div className="grid grid-3">
        {plans.map((plan) => {
          const isSelected = selectedId === plan.id;
          return (
            <div
              key={plan.id}
              className={`plan-card ${isSelected ? 'selected' : ''} ${!plan.isAffordable ? 'unaffordable' : ''}`}
              onClick={() => handleSelectPlan(plan)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') handleSelectPlan(plan);
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div>
                  <h3 style={{ fontSize: 16, color: 'var(--color-navy-900)' }}>{plan.name}</h3>
                  <p style={{ fontSize: 12, color: 'var(--color-text-muted)', marginTop: 3 }}>
                    {plan.subtitle}
                  </p>
                </div>
                <Badge tone={plan.affordabilityTone}>{plan.affordabilityStatus}</Badge>
              </div>

              <div style={{ padding: '10px 12px', borderRadius: 'var(--radius-md)', background: 'var(--color-surface-muted)' }}>
                <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--color-text-muted)', fontWeight: 700 }}>
                  Additional Monthly Repayment
                </div>
                <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--color-navy-900)', marginTop: 2 }} className="tabular-nums">
                  {formatCurrency(plan.additionalRepayment, currency)}
                </div>
              </div>

              <div>
                <div className="plan-row">
                  <span className="text-secondary">Total Monthly Debt Pay</span>
                  <strong className="tabular-nums">{formatCurrency(plan.totalMonthlyDebtPayments, currency)}</strong>
                </div>
                <div className="plan-row">
                  <span className="text-secondary">Remaining Monthly Cash</span>
                  <strong
                    className="tabular-nums"
                    style={{ color: plan.remainingMonthlyCash < 0 ? 'var(--color-red-600)' : 'var(--color-teal-700)' }}
                  >
                    {formatCurrency(plan.remainingMonthlyCash, currency)}
                  </strong>
                </div>
                <div className="plan-row">
                  <span className="text-secondary">Est. 6-Mo Debt Reduction</span>
                  <strong className="tabular-nums">{formatCurrency(plan.estimatedDebtReduction6Mo, currency)}</strong>
                </div>
                <div className="plan-row">
                  <span className="text-secondary">Utilization After 1 Mo</span>
                  <strong className="tabular-nums">
                    {summary.hasCards ? formatPercent(plan.utilizationAfter1Mo) : 'N/A'}
                  </strong>
                </div>
                <div className="plan-row">
                  <span className="text-secondary">Utilization After 6 Mo</span>
                  <strong className="tabular-nums text-teal">
                    {summary.hasCards ? formatPercent(plan.utilizationAfter6Mo) : 'N/A'}
                  </strong>
                </div>
                <div className="plan-row">
                  <span className="text-secondary">Est. Months to Clear Cards</span>
                  <strong className="tabular-nums">
                    {plan.monthsToClearCards === 0
                      ? 'No card debt'
                      : plan.monthsToClearCards === null
                        ? '—'
                        : `~${plan.monthsToClearCards} mo`}
                  </strong>
                </div>
              </div>

              <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', lineHeight: 1.45 }}>
                <strong>Savings Impact:</strong> {plan.savingsImpact}
              </div>

              <button
                type="button"
                className={`btn btn-sm ${isSelected ? 'btn-primary' : 'btn-secondary'}`}
                onClick={(e) => {
                  e.stopPropagation();
                  handleSelectPlan(plan);
                }}
              >
                {isSelected ? 'Selected Plan' : `Select ${plan.name}`}
              </button>
            </div>
          );
        })}
      </div>

      {/* Custom Slider + Chart */}
      <div className="grid grid-2">
        <Card
          title="Custom Repayment Adjustment"
          subtitle="Move the slider or enter an exact amount to test affordability live."
          headerAction={
            <Badge tone={customPlan.affordabilityTone}>{customPlan.affordabilityStatus}</Badge>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="form-group">
              <label className="form-label">
                Custom Additional Monthly Repayment
                <span className="form-label-hint">
                  Budget: {formatCurrency(Math.max(0, availableBudget), currency)}
                </span>
              </label>
              <div className="input-wrapper">
                <span className="input-prefix">{symbol}</span>
                <input
                  type="number"
                  min="0"
                  step="500"
                  className={`form-input has-prefix ${!customPlan.isAffordable ? 'error' : ''}`}
                  value={customPlan.additionalRepayment}
                  onChange={(e) =>
                    updateRepaymentState({
                      selectedPlanId: 'custom',
                      customAmount: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                />
              </div>
              <input
                type="range"
                className="range-slider"
                min="0"
                max={sliderMax}
                step="500"
                value={Math.min(sliderMax, customPlan.additionalRepayment)}
                onChange={(e) =>
                  updateRepaymentState({
                    selectedPlanId: 'custom',
                    customAmount: Number(e.target.value),
                  })
                }
                style={{ marginTop: 10 }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--color-text-muted)' }}>
                <span>{formatCurrency(0, currency)}</span>
                <span>Safe 80%: {formatCurrency(repaymentPlans.suggestedMaxSafe, currency)}</span>
                <span>{formatCurrency(sliderMax, currency)}</span>
              </div>
            </div>

            <div className="dynamic-item-card" style={{ background: customPlan.isAffordable ? 'var(--color-surface-muted)' : 'var(--color-red-50)', borderColor: customPlan.isAffordable ? 'var(--color-border)' : 'var(--color-red-100)' }}>
              <div className="plan-row">
                <span>Total Monthly Debt Payments</span>
                <strong className="tabular-nums">{formatCurrency(customPlan.totalMonthlyDebtPayments, currency)}</strong>
              </div>
              <div className="plan-row">
                <span>Remaining Monthly Cash</span>
                <strong className="tabular-nums" style={{ color: customPlan.remainingMonthlyCash < 0 ? 'var(--color-red-600)' : 'var(--color-teal-700)' }}>
                  {formatCurrency(customPlan.remainingMonthlyCash, currency)}
                </strong>
              </div>
              <div className="plan-row">
                <span>Utilization After 1 Month</span>
                <strong className="tabular-nums">
                  {summary.hasCards ? formatPercent(customPlan.utilizationAfter1Mo) : 'N/A'}
                </strong>
              </div>
              <div className="plan-row">
                <span>Utilization After 6 Months</span>
                <strong className="tabular-nums text-teal">
                  {summary.hasCards ? formatPercent(customPlan.utilizationAfter6Mo) : 'N/A'}
                </strong>
              </div>
              <div className="plan-row">
                <span>Savings Impact</span>
                <span style={{ fontSize: 12, textAlign: 'right', maxWidth: 240 }}>{customPlan.savingsImpact}</span>
              </div>
            </div>
          </div>
        </Card>

        <Card
          title="Strategy Comparison Chart"
          subtitle="Monthly extra repayment vs remaining cash cushion across plans."
        >
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip content={<ChartTooltip currency={currency} />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Extra Repayment" fill="#0b1f3a" radius={[5, 5, 0, 0]} maxBarSize={38} />
                <Bar dataKey="Remaining Cash" fill="#0d9488" radius={[5, 5, 0, 0]} maxBarSize={38} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <PrivacyBanner variant="disclaimer">
        <strong>Projection Assumption:</strong> Debt reduction and payoff-month figures reflect
        principal reduction estimates assuming no new card spends and exclude compounding future
        revolving interest charges. Always preserve an emergency cash buffer.
      </PrivacyBanner>
    </AppLayout>
  );
}
