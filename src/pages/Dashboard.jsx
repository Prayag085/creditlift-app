import React from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  ReferenceLine,
} from 'recharts';
import {
  Gauge,
  Percent,
  Wallet,
  CreditCard,
  Landmark,
  ShieldAlert,
  ArrowRight,
  Edit3,
  Sparkles,
  CheckCircle2,
  TrendingUp,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout.jsx';
import Card from '../components/common/Card.jsx';
import StatCard from '../components/common/StatCard.jsx';
import Badge from '../components/common/Badge.jsx';
import ProgressBar from '../components/common/ProgressBar.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import PrivacyBanner from '../components/common/PrivacyBanner.jsx';
import ChartTooltip from '../components/charts/ChartTooltip.jsx';
import { useCredit } from '../context/CreditContext.jsx';
import { useCreditMetrics } from '../hooks/useCreditMetrics.js';
import { formatCompactCurrency, formatCurrency, formatPercent } from '../utils/formatters.js';

const ALLOCATION_COLORS = ['#0b1f3a', '#1d4ed8', '#0d9488', '#64748b'];
const DEBT_COLORS = ['#d97706', '#2563eb', '#0d9488'];

export default function Dashboard() {
  const { hasProfile, isDemo, currency, completedTasks } = useCredit();
  const { summary, riskReport, recoveryTasks } = useCreditMetrics();

  if (!hasProfile || !summary) {
    return (
      <AppLayout
        title="Credit Health Dashboard"
        subtitle="Real-time financial snapshot built from your entered profile"
      >
        <EmptyState />
      </AppLayout>
    );
  }

  const incomeAllocationData = [
    { name: 'Essential Expenses', value: summary.expenses },
    { name: 'Existing EMIs', value: summary.effectiveMonthlyEmis },
    { name: 'Planned Savings', value: summary.savingsContribution },
    { name: 'Remaining Budget', value: Math.max(0, summary.budget.remaining) },
  ].filter((d) => d.value > 0);

  const cardUtilData = summary.cards.map((c) => ({
    name: c.name.length > 14 ? `${c.name.slice(0, 14)}…` : c.name,
    utilization: Number(c.utilization.toFixed(1)),
    balance: c.balance,
    limit: c.limit,
  }));

  const debtMixData = [
    { name: 'Credit Cards', value: summary.totalCardBalance },
    { name: 'Unsecured Loans', value: summary.unsecuredLoans.reduce((s, l) => s + l.outstanding, 0) },
    { name: 'Secured Loans', value: summary.securedLoans.reduce((s, l) => s + l.outstanding, 0) },
  ].filter((d) => d.value > 0);

  const doneCount = recoveryTasks.filter((t) => completedTasks[t.id]).length;
  const planPct = recoveryTasks.length > 0 ? Math.round((doneCount / recoveryTasks.length) * 100) : 0;

  const scoreTone = summary.scoreCategory.tone;
  const scoreBorderColor =
    scoreTone === 'green'
      ? 'var(--color-green-600)'
      : scoreTone === 'teal'
        ? 'var(--color-teal-600)'
        : scoreTone === 'amber'
          ? 'var(--color-amber-600)'
          : scoreTone === 'red'
            ? 'var(--color-red-600)'
            : 'var(--color-border-strong)';

  return (
    <AppLayout
      title="Credit Health Dashboard"
      subtitle="Consolidated financial overview powered by transparent local calculations"
    >
      {isDemo && (
        <div className="alert warning" style={{ padding: '10px 14px' }}>
          <Sparkles size={16} className="alert-icon" />
          <div className="alert-content" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <span>
              <strong>Demonstration Data Active:</strong> All numbers below are illustrative sample figures.
            </span>
            <Link to="/profile" className="btn btn-secondary btn-sm">
              <Edit3 size={13} />
              Enter Your Own Data
            </Link>
          </div>
        </div>
      )}

      {/* Top Row: Score / Health Indicator & Quick Actions */}
      <div className="grid grid-2-1">
        <Card compact>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 18 }}>
            <div className="score-badge-box">
              <div className="score-circle" style={{ borderColor: scoreBorderColor }}>
                <span className="score-circle-value tabular-nums">
                  {summary.creditScore ? summary.creditScore : '—'}
                </span>
                <span className="score-circle-max">{summary.creditScore ? '/ 900' : 'N/A'}</span>
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <h2 style={{ fontSize: 17, color: 'var(--color-navy-900)' }}>
                    {summary.creditScore ? 'Manually Entered Score' : 'No Credit Score Entered'}
                  </h2>
                  <Badge tone={summary.scoreCategory.tone}>{summary.scoreCategory.label}</Badge>
                </div>
                <p style={{ fontSize: 12.5, color: 'var(--color-text-secondary)', marginTop: 4, maxWidth: 440 }}>
                  {summary.creditScore
                    ? 'Displayed strictly as you entered it in Financial Profile. CreditLift does not fetch live CIBIL or bureau data.'
                    : 'Credit score entry is optional. All utilization, DTI, and repayment analytics run accurately without it.'}
                </p>
              </div>
            </div>
            <div className="action-group">
              <Link to="/profile" className="btn btn-secondary btn-sm">
                <Edit3 size={14} />
                Edit Profile
              </Link>
              <Link to="/repayment" className="btn btn-primary btn-sm">
                Plan Repayment
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </Card>

        <Card compact>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--color-navy-900)' }}>
                Rule-Based Risk Overview
              </span>
              <Badge
                tone={
                  riskReport.overallLevel === 'critical'
                    ? 'red'
                    : riskReport.overallLevel === 'high'
                      ? 'amber'
                      : riskReport.overallLevel === 'moderate'
                        ? 'amber'
                        : 'green'
                }
              >
                {riskReport.overallLevel.toUpperCase()} RISK
              </Badge>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Badge tone="red">{riskReport.counts.critical} Critical</Badge>
              <Badge tone="amber">{riskReport.counts.high} High</Badge>
              <Badge tone="blue">{riskReport.counts.moderate} Moderate</Badge>
              <Badge tone="green">{riskReport.counts.low} Healthy</Badge>
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--color-text-muted)' }}>
              Educational rule index: <strong>{riskReport.healthIndex}/100</strong> (not a bureau score)
            </div>
          </div>
        </Card>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-4">
        <StatCard
          label="Credit Utilization"
          value={summary.hasCards ? formatPercent(summary.overallUtilization) : 'N/A'}
          subtext={summary.hasCards ? `${formatCurrency(summary.totalCardBalance, currency)} / ${formatCurrency(summary.totalCardLimit, currency)}` : 'No cards added'}
          icon={Gauge}
          iconTone={summary.utilizationBand.tone === 'red' ? 'red' : summary.utilizationBand.tone === 'amber' ? 'amber' : 'teal'}
          badgeText={summary.hasCards ? summary.utilizationBand.label : 'Optional'}
          badgeTone={summary.hasCards ? summary.utilizationBand.tone : 'neutral'}
        />
        <StatCard
          label="Debt-to-Income Ratio"
          value={formatPercent(summary.dtiRatio)}
          subtext={`${formatCurrency(summary.effectiveMonthlyEmis, currency)} EMIs / mo`}
          icon={Percent}
          iconTone={summary.dtiBand.tone === 'red' ? 'red' : summary.dtiBand.tone === 'amber' ? 'amber' : 'green'}
          badgeText={summary.dtiBand.label}
          badgeTone={summary.dtiBand.tone}
        />
        <StatCard
          label="Remaining Repayment Budget"
          value={formatCurrency(summary.budget.remaining, currency)}
          subtext="After expenses, EMIs & savings"
          icon={Wallet}
          iconTone={summary.budget.isDeficit ? 'red' : 'navy'}
          badgeText={summary.budget.isDeficit ? 'Deficit' : 'Available'}
          badgeTone={summary.budget.isDeficit ? 'red' : 'teal'}
        />
        <StatCard
          label="Total Available Credit"
          value={formatCurrency(summary.totalAvailableCredit, currency)}
          subtext={`Across ${summary.cards.length} active ${summary.cards.length === 1 ? 'card' : 'cards'}`}
          icon={CreditCard}
          iconTone="blue"
          badgeText={summary.hasCards ? `${formatPercent(100 - Math.min(100, summary.overallUtilization))} open` : '—'}
          badgeTone="blue"
        />
      </div>

      {/* Secondary Debt & Cash Summary Row */}
      <div className="grid grid-4">
        <StatCard
          label="Monthly Income"
          value={formatCurrency(summary.income, currency)}
          subtext={`Expenses: ${formatCurrency(summary.expenses, currency)}`}
          icon={TrendingUp}
          iconTone="green"
        />
        <StatCard
          label="Credit Card Outstanding"
          value={formatCurrency(summary.totalCardBalance, currency)}
          subtext={summary.paydownTo30 > 0 ? `${formatCurrency(summary.paydownTo30, currency)} to 30%` : 'Within 30% guideline'}
          icon={CreditCard}
          iconTone={summary.overallUtilization > 50 ? 'amber' : 'teal'}
        />
        <StatCard
          label="Active Loan Outstanding"
          value={formatCurrency(summary.totalLoanOutstanding, currency)}
          subtext={`${summary.loans.length} active ${summary.loans.length === 1 ? 'loan' : 'loans'}`}
          icon={Landmark}
          iconTone="navy"
        />
        <StatCard
          label="Monthly Obligations"
          value={formatCurrency(summary.effectiveMonthlyEmis + summary.estimatedMinCardPayment, currency)}
          subtext="EMIs + est. 5% min card due"
          icon={ShieldAlert}
          iconTone="amber"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-2">
        <Card
          title="Monthly Income Allocation"
          subtitle="How your income divides across essentials, EMIs, savings, and remaining cash."
        >
          <div className="chart-container sm">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={incomeAllocationData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={86}
                  paddingAngle={2}
                >
                  {incomeAllocationData.map((_, idx) => (
                    <Cell key={idx} fill={ALLOCATION_COLORS[idx % ALLOCATION_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip currency={currency} />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10, marginTop: 10 }}>
            {incomeAllocationData.map((item, idx) => (
              <div key={item.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 7, color: 'var(--color-text-secondary)' }}>
                  <span style={{ width: 9, height: 9, borderRadius: 2, background: ALLOCATION_COLORS[idx % ALLOCATION_COLORS.length] }} />
                  {item.name}
                </span>
                <strong className="tabular-nums">{formatCompactCurrency(item.value, currency)}</strong>
              </div>
            ))}
          </div>
        </Card>

        <Card
          title="Credit Card Utilization by Card"
          subtitle="Dashed line marks the 30% educational guideline (not a guaranteed score threshold)."
          headerAction={
            <Link to="/utilization" className="btn btn-ghost btn-sm">
              Optimize
              <ArrowRight size={13} />
            </Link>
          }
        >
          {summary.hasCards ? (
            <div className="chart-container sm" style={{ height: 270 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cardUtilData} margin={{ top: 12, right: 12, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis unit="%" domain={[0, (max) => Math.max(100, Math.ceil(max / 10) * 10)]} tick={{ fontSize: 12, fill: '#475569' }} />
                  <Tooltip content={<ChartTooltip valueType="percent" />} />
                  <ReferenceLine y={30} stroke="#0d9488" strokeDasharray="4 4" strokeWidth={2} />
                  <Bar dataKey="utilization" name="Utilization" radius={[6, 6, 0, 0]} maxBarSize={52}>
                    {cardUtilData.map((entry, idx) => (
                      <Cell
                        key={idx}
                        fill={
                          entry.utilization > 75
                            ? '#dc2626'
                            : entry.utilization > 50
                              ? '#d97706'
                              : entry.utilization > 30
                                ? '#2563eb'
                                : '#0d9488'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div style={{ padding: '48px 16px', textAlign: 'center', color: 'var(--color-text-muted)' }}>
              Add credit cards in Financial Profile to inspect card-level utilization.
            </div>
          )}
        </Card>
      </div>

      {/* Bottom Row: Debt Mix, Top Risks & Recovery Progress */}
      <div className="grid grid-3">
        <Card title="Debt Mix Breakdown" subtitle={`Total debt: ${formatCurrency(summary.totalDebtOutstanding, currency)}`}>
          {debtMixData.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {debtMixData.map((item, idx) => {
                const pct = summary.totalDebtOutstanding > 0 ? (item.value / summary.totalDebtOutstanding) * 100 : 0;
                return (
                  <div key={item.name} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                      <span className="font-semibold">{item.name}</span>
                      <span className="tabular-nums text-secondary">
                        {formatCurrency(item.value, currency)} ({formatPercent(pct, 0)})
                      </span>
                    </div>
                    <ProgressBar
                      value={pct}
                      max={100}
                      tone={idx === 0 ? 'amber' : idx === 1 ? 'blue' : 'teal'}
                      size="sm"
                    />
                  </div>
                );
              })}
              <div style={{ marginTop: 4, fontSize: 12, color: 'var(--color-text-muted)' }}>
                Emergency savings cover <strong>{summary.emergencyMonths.toFixed(1)} months</strong> of essential expenses + EMIs.
              </div>
            </div>
          ) : (
            <div style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>
              No outstanding credit card or loan balances recorded.
            </div>
          )}
        </Card>

        <Card
          title="Priority Risk Indicators"
          subtitle="Top findings from the rule-based analyzer"
          headerAction={
            <Link to="/analyzer" className="btn btn-ghost btn-sm">
              View All
              <ArrowRight size={13} />
            </Link>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {riskReport.findings.slice(0, 4).map((f) => (
              <div
                key={f.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  padding: '9px 11px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--color-surface-muted)',
                  border: '1px solid var(--color-border)',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-navy-900)' }}>
                    {f.category}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--color-text-muted)' }}>{f.metricLabel}</div>
                </div>
                <Badge
                  tone={
                    f.severity === 'critical'
                      ? 'red'
                      : f.severity === 'high' || f.severity === 'moderate'
                        ? 'amber'
                        : 'green'
                  }
                >
                  {f.severity}
                </Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card
          title="Recovery Plan Progress"
          subtitle={`${doneCount} of ${recoveryTasks.length} personalized tasks completed`}
          headerAction={
            <Link to="/recovery-plan" className="btn btn-ghost btn-sm">
              Open Plan
              <ArrowRight size={13} />
            </Link>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 28, fontWeight: 800, color: 'var(--color-navy-900)' }} className="tabular-nums">
                {planPct}%
              </span>
              <Badge tone={planPct >= 75 ? 'green' : planPct >= 35 ? 'teal' : 'navy'} icon={CheckCircle2}>
                {doneCount}/{recoveryTasks.length} Done
              </Badge>
            </div>
            <ProgressBar value={planPct} max={100} tone="teal" size="lg" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              {recoveryTasks.slice(0, 3).map((t) => (
                <div key={t.id} style={{ fontSize: 12.5, display: 'flex', gap: 7, alignItems: 'center', color: completedTasks[t.id] ? 'var(--color-text-muted)' : 'var(--color-text-primary)' }}>
                  <CheckCircle2
                    size={14}
                    style={{ color: completedTasks[t.id] ? 'var(--color-teal-600)' : 'var(--color-border-strong)', flexShrink: 0 }}
                  />
                  <span style={{ textDecoration: completedTasks[t.id] ? 'line-through' : 'none', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {t.title}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      <PrivacyBanner variant="disclaimer">
        <strong>Transparency Note:</strong> All figures on this dashboard are calculated locally from
        your profile inputs. CreditLift does not retrieve live bureau data or replicate official CIBIL
        scoring algorithms.
      </PrivacyBanner>
    </AppLayout>
  );
}
