import React, { useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts';
import {
  TrendingUp,
  Plus,
  Camera,
  Trash2,
  Award,
  ArrowDownRight,
  ArrowUpRight,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout.jsx';
import Card from '../components/common/Card.jsx';
import Badge from '../components/common/Badge.jsx';
import PrivacyBanner from '../components/common/PrivacyBanner.jsx';
import ChartTooltip from '../components/charts/ChartTooltip.jsx';
import { useCredit } from '../context/CreditContext.jsx';
import { useCreditMetrics } from '../hooks/useCreditMetrics.js';
import {
  CURRENCY_CONFIG,
  formatCurrency,
  formatMonthLabel,
  formatPercent,
  getCurrentMonthKey,
} from '../utils/formatters.js';

export default function ProgressTracker() {
  const {
    hasProfile,
    currency,
    progressHistory,
    completedTasks,
    addOrUpdateProgressSnapshot,
    deleteProgressSnapshot,
  } = useCredit();
  const { summary, recoveryTasks } = useCreditMetrics();

  const symbol = (CURRENCY_CONFIG[currency] || CURRENCY_CONFIG.INR).symbol;
  const completedCount = recoveryTasks.filter((t) => completedTasks[t.id]).length;

  const [form, setForm] = useState({
    month: getCurrentMonthKey(),
    utilization: '',
    cardOutstanding: '',
    loanOutstanding: '',
    monthlyRepayment: '',
    savingsBalance: '',
    tasksCompleted: completedCount,
  });
  const [formError, setFormError] = useState('');

  const handleCaptureCurrent = () => {
    if (!summary) return;
    addOrUpdateProgressSnapshot({
      month: getCurrentMonthKey(),
      utilization: Number(summary.overallUtilization.toFixed(1)),
      cardOutstanding: Math.round(summary.totalCardBalance),
      loanOutstanding: Math.round(summary.totalLoanOutstanding),
      monthlyRepayment: Math.round(summary.effectiveMonthlyEmis),
      savingsBalance: Math.round(summary.currentSavings),
      tasksCompleted: completedCount,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.month) {
      setFormError('Select a month for this snapshot.');
      return;
    }
    const util = Number(form.utilization);
    const cardBal = Number(form.cardOutstanding);
    const loanBal = Number(form.loanOutstanding);
    const repay = Number(form.monthlyRepayment);
    const savings = Number(form.savingsBalance);
    const tasks = Number(form.tasksCompleted);

    if (
      [util, cardBal, loanBal, repay, savings, tasks].some((v) => Number.isNaN(v) || v < 0) ||
      util > 200
    ) {
      setFormError('All snapshot values must be valid non-negative numbers (utilization ≤ 200%).');
      return;
    }

    setFormError('');
    addOrUpdateProgressSnapshot({
      month: form.month,
      utilization: Number(util.toFixed(1)),
      cardOutstanding: Math.round(cardBal),
      loanOutstanding: Math.round(loanBal),
      monthlyRepayment: Math.round(repay),
      savingsBalance: Math.round(savings),
      tasksCompleted: Math.round(tasks),
    });
  };

  const sorted = [...progressHistory].sort((a, b) => a.month.localeCompare(b.month));
  const latest = sorted.length > 0 ? sorted[sorted.length - 1] : null;
  const previous = sorted.length > 1 ? sorted[sorted.length - 2] : null;

  const chartData = sorted.map((item) => ({
    ...item,
    label: formatMonthLabel(item.month),
    totalDebt: item.cardOutstanding + item.loanOutstanding,
  }));

  // Milestones earned from real user data/snapshots
  const milestones = [
    {
      id: 'first_snapshot',
      title: 'First Snapshot Logged',
      achieved: sorted.length >= 1,
      desc: 'Start tracking real monthly numbers.',
    },
    {
      id: 'two_months',
      title: 'Consistent Tracker (2+ Months)',
      achieved: sorted.length >= 2,
      desc: 'Compare month-over-month progress.',
    },
    {
      id: 'util_under_30',
      title: 'Under 30% Utilization',
      achieved: Boolean(latest && latest.utilization <= 30) || Boolean(summary?.hasCards && summary.overallUtilization <= 30),
      desc: 'Reach the 30% educational guideline.',
    },
    {
      id: 'util_improved',
      title: 'Utilization Trend Improved',
      achieved: Boolean(previous && latest && latest.utilization < previous.utilization),
      desc: 'Lower utilization vs prior month.',
    },
    {
      id: 'debt_reduced',
      title: 'Total Debt Reduced',
      achieved: Boolean(
        previous &&
          latest &&
          latest.cardOutstanding + latest.loanOutstanding <
            previous.cardOutstanding + previous.loanOutstanding
      ),
      desc: 'Lower combined debt vs prior month.',
    },
    {
      id: 'tasks_half',
      title: '50%+ Recovery Tasks Done',
      achieved: recoveryTasks.length > 0 && completedCount / recoveryTasks.length >= 0.5,
      desc: 'Complete half of your recovery checklist.',
    },
  ];

  const renderDeltaBadge = (curr, prev, type = 'currency', lowerIsBetter = true) => {
    if (prev === null || prev === undefined) return <Badge tone="neutral">Baseline</Badge>;
    const diff = curr - prev;
    if (Math.abs(diff) < 0.05) return <Badge tone="neutral">Unchanged</Badge>;
    const improved = lowerIsBetter ? diff < 0 : diff > 0;
    const Icon = diff < 0 ? ArrowDownRight : ArrowUpRight;
    const text =
      type === 'percent'
        ? `${diff > 0 ? '+' : ''}${diff.toFixed(1)} pts`
        : type === 'number'
          ? `${diff > 0 ? '+' : ''}${Math.round(diff)}`
          : `${diff > 0 ? '+' : ''}${formatCurrency(diff, currency)}`;
    return (
      <Badge tone={improved ? 'green' : 'amber'} icon={Icon}>
        {text}
      </Badge>
    );
  };

  return (
    <AppLayout
      title="Monthly Progress Tracker"
      subtitle="Log actual monthly snapshots to measure utilization, debt, savings, and task completion over time"
    >
      <PrivacyBanner variant="disclaimer">
        <strong>No Fabricated History:</strong> CreditLift never auto-generates fake past months
        or claims actual credit score increases. Save your own monthly snapshots below—all history
        is stored locally in your browser.
      </PrivacyBanner>

      {/* Capture Toolbar */}
      <div className="action-toolbar">
        <div>
          <strong style={{ fontSize: 14, color: 'var(--color-navy-900)' }}>
            {sorted.length} Monthly {sorted.length === 1 ? 'Snapshot' : 'Snapshots'} Recorded
          </strong>
          <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
            Saving a snapshot with the same month updates that month’s entry.
          </div>
        </div>
        {hasProfile && (
          <button type="button" className="btn btn-primary btn-sm" onClick={handleCaptureCurrent}>
            <Camera size={14} />
            Capture Current Profile ({formatMonthLabel(getCurrentMonthKey())})
          </button>
        )}
      </div>

      {/* Month-over-Month Comparison */}
      {latest && (
        <div className="grid grid-4">
          <Card compact>
            <div className="stat-label">Credit Utilization ({formatMonthLabel(latest.month)})</div>
            <div className="stat-value" style={{ margin: '6px 0' }}>{formatPercent(latest.utilization)}</div>
            <div className="stat-meta">
              <span>{previous ? `Prev: ${formatPercent(previous.utilization)}` : 'First month'}</span>
              {renderDeltaBadge(latest.utilization, previous?.utilization, 'percent', true)}
            </div>
          </Card>
          <Card compact>
            <div className="stat-label">Card Outstanding</div>
            <div className="stat-value" style={{ margin: '6px 0' }}>{formatCurrency(latest.cardOutstanding, currency)}</div>
            <div className="stat-meta">
              <span>{previous ? `Prev: ${formatCurrency(previous.cardOutstanding, currency)}` : 'First month'}</span>
              {renderDeltaBadge(latest.cardOutstanding, previous?.cardOutstanding, 'currency', true)}
            </div>
          </Card>
          <Card compact>
            <div className="stat-label">Loan Outstanding</div>
            <div className="stat-value" style={{ margin: '6px 0' }}>{formatCurrency(latest.loanOutstanding, currency)}</div>
            <div className="stat-meta">
              <span>{previous ? `Prev: ${formatCurrency(previous.loanOutstanding, currency)}` : 'First month'}</span>
              {renderDeltaBadge(latest.loanOutstanding, previous?.loanOutstanding, 'currency', true)}
            </div>
          </Card>
          <Card compact>
            <div className="stat-label">Savings Balance</div>
            <div className="stat-value" style={{ margin: '6px 0' }}>{formatCurrency(latest.savingsBalance, currency)}</div>
            <div className="stat-meta">
              <span>{previous ? `Prev: ${formatCurrency(previous.savingsBalance, currency)}` : 'First month'}</span>
              {renderDeltaBadge(latest.savingsBalance, previous?.savingsBalance, 'currency', false)}
            </div>
          </Card>
        </div>
      )}

      {/* Charts (only shown when data exists) */}
      {sorted.length > 0 ? (
        <div className="grid grid-2">
          <Card title="Utilization Trend (%)" subtitle="Logged monthly utilization vs 30% guideline.">
            <div className="chart-container sm">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 12, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis unit="%" domain={[0, (max) => Math.max(60, Math.ceil(max / 10) * 10)]} tick={{ fontSize: 12, fill: '#475569' }} />
                  <Tooltip content={<ChartTooltip valueType="percent" />} />
                  <ReferenceLine y={30} stroke="#0d9488" strokeDasharray="4 4" strokeWidth={2} />
                  <Line type="monotone" dataKey="utilization" name="Utilization" stroke="#0b1f3a" strokeWidth={2.5} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card title="Debt & Savings Trend" subtitle="Card + loan debt balance vs liquid savings balance.">
            <div className="chart-container sm">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip content={<ChartTooltip currency={currency} />} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="totalDebt" name="Total Debt" fill="#d97706" radius={[5, 5, 0, 0]} maxBarSize={36} />
                  <Bar dataKey="savingsBalance" name="Savings Balance" fill="#0d9488" radius={[5, 5, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      ) : (
        <Card>
          <div style={{ textAlign: 'center', padding: '32px 16px' }}>
            <TrendingUp size={32} style={{ color: 'var(--color-navy-900)', margin: '0 auto 10px' }} />
            <h3 style={{ fontSize: 17, color: 'var(--color-navy-900)', marginBottom: 6 }}>
              Start Your Real Progress Timeline
            </h3>
            <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', maxWidth: 480, margin: '0 auto' }}>
              Click &ldquo;Capture Current Profile&rdquo; above (if your profile is set up) or log
              a manual monthly snapshot below to generate live trend charts.
            </p>
          </div>
        </Card>
      )}

      {/* Manual Entry Form + Milestones */}
      <div className="grid grid-1-2">
        <Card title="Add / Update Monthly Snapshot" subtitle="Record past or current monthly figures manually.">
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Month</label>
              <input
                type="month"
                className="form-input"
                value={form.month}
                onChange={(e) => setForm((p) => ({ ...p, month: e.target.value }))}
              />
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Utilization (%)</label>
                <input
                  type="number"
                  min="0"
                  max="200"
                  step="0.1"
                  className="form-input"
                  placeholder="45.0"
                  value={form.utilization}
                  onChange={(e) => setForm((p) => ({ ...p, utilization: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Tasks Completed</label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  className="form-input"
                  value={form.tasksCompleted}
                  onChange={(e) => setForm((p) => ({ ...p, tasksCompleted: e.target.value }))}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Credit Card Outstanding</label>
              <div className="input-wrapper">
                <span className="input-prefix">{symbol}</span>
                <input
                  type="number"
                  min="0"
                  step="500"
                  className="form-input has-prefix"
                  placeholder="120000"
                  value={form.cardOutstanding}
                  onChange={(e) => setForm((p) => ({ ...p, cardOutstanding: e.target.value }))}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Loan Outstanding</label>
              <div className="input-wrapper">
                <span className="input-prefix">{symbol}</span>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  className="form-input has-prefix"
                  placeholder="250000"
                  value={form.loanOutstanding}
                  onChange={(e) => setForm((p) => ({ ...p, loanOutstanding: e.target.value }))}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Monthly Repayment Paid</label>
              <div className="input-wrapper">
                <span className="input-prefix">{symbol}</span>
                <input
                  type="number"
                  min="0"
                  step="500"
                  className="form-input has-prefix"
                  placeholder="22000"
                  value={form.monthlyRepayment}
                  onChange={(e) => setForm((p) => ({ ...p, monthlyRepayment: e.target.value }))}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Savings Balance</label>
              <div className="input-wrapper">
                <span className="input-prefix">{symbol}</span>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  className="form-input has-prefix"
                  placeholder="75000"
                  value={form.savingsBalance}
                  onChange={(e) => setForm((p) => ({ ...p, savingsBalance: e.target.value }))}
                />
              </div>
            </div>

            {formError && <span className="form-error">{formError}</span>}

            <button type="submit" className="btn btn-primary btn-sm">
              <Plus size={15} />
              Save Monthly Snapshot
            </button>
          </form>
        </Card>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <Card title="Milestones" subtitle="Unlocked strictly from your actual profile and recorded snapshots." icon={Award}>
            <div className="grid grid-2" style={{ gap: 10 }}>
              {milestones.map((m) => (
                <div
                  key={m.id}
                  className="dynamic-item-card"
                  style={{
                    padding: 12,
                    gap: 4,
                    background: m.achieved ? 'var(--color-teal-50)' : 'var(--color-surface-muted)',
                    borderColor: m.achieved ? 'var(--color-teal-100)' : 'var(--color-border)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <strong style={{ fontSize: 12.8, color: 'var(--color-navy-900)' }}>{m.title}</strong>
                    <Badge tone={m.achieved ? 'teal' : 'neutral'}>
                      {m.achieved ? 'Earned' : 'Locked'}
                    </Badge>
                  </div>
                  <span style={{ fontSize: 11.8, color: 'var(--color-text-secondary)' }}>{m.desc}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card title="Progress History Table" subtitle="All manually recorded monthly snapshots.">
            {sorted.length === 0 ? (
              <div style={{ fontSize: 13, color: 'var(--color-text-muted)', textAlign: 'center', padding: 16 }}>
                No monthly records yet.
              </div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Month</th>
                      <th className="num">Util</th>
                      <th className="num">Card Debt</th>
                      <th className="num">Loan Debt</th>
                      <th className="num">Repaid</th>
                      <th className="num">Savings</th>
                      <th className="num">Tasks</th>
                      <th className="num"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...sorted].reverse().map((row) => (
                      <tr key={row.month}>
                        <td className="font-semibold">{formatMonthLabel(row.month)}</td>
                        <td className="num">{formatPercent(row.utilization)}</td>
                        <td className="num">{formatCurrency(row.cardOutstanding, currency)}</td>
                        <td className="num">{formatCurrency(row.loanOutstanding, currency)}</td>
                        <td className="num">{formatCurrency(row.monthlyRepayment, currency)}</td>
                        <td className="num">{formatCurrency(row.savingsBalance, currency)}</td>
                        <td className="num">{row.tasksCompleted}</td>
                        <td className="num">
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            style={{ padding: '4px 7px' }}
                            onClick={() => deleteProgressSnapshot(row.month)}
                            aria-label={`Delete snapshot ${row.month}`}
                          >
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
