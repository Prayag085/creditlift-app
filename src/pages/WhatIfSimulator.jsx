import React, { useState, useEffect, useMemo } from 'react';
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
import { SlidersHorizontal, RotateCcw, AlertTriangle, ArrowRight, Sparkles } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout.jsx';
import Card from '../components/common/Card.jsx';
import Badge from '../components/common/Badge.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import ChartTooltip from '../components/charts/ChartTooltip.jsx';
import { useCredit } from '../context/CreditContext.jsx';
import { useCreditMetrics } from '../hooks/useCreditMetrics.js';
import { runWhatIfSimulation } from '../utils/simulation.js';
import { CURRENCY_CONFIG, formatCurrency, formatPercent } from '../utils/formatters.js';

export default function WhatIfSimulator() {
  const { hasProfile, currency } = useCredit();
  const { summary } = useCreditMetrics();

  const [inputs, setInputs] = useState({
    cardRepayment: 0,
    loanRepayment: 0,
    monthlySavingsContribution: 0,
    monthlyExpenses: 0,
  });

  useEffect(() => {
    if (!summary) return;
    setInputs({
      cardRepayment: Math.min(summary.totalCardBalance, Math.round(Math.max(0, summary.budget.remaining) * 0.4)),
      loanRepayment: 0,
      monthlySavingsContribution: summary.savingsContribution,
      monthlyExpenses: summary.expenses,
    });
  }, [summary?.income, summary?.expenses, summary?.savingsContribution, summary?.totalCardBalance]);

  const sim = useMemo(() => (summary ? runWhatIfSimulation(summary, inputs) : null), [summary, inputs]);

  if (!hasProfile || !summary || !sim) {
    return (
      <AppLayout
        title="What-If Financial Simulator"
        subtitle="Test changes to repayments, expenses, and savings with instant side-by-side comparison"
      >
        <EmptyState />
      </AppLayout>
    );
  }

  const symbol = (CURRENCY_CONFIG[currency] || CURRENCY_CONFIG.INR).symbol;

  const handleReset = () => {
    setInputs({
      cardRepayment: 0,
      loanRepayment: 0,
      monthlySavingsContribution: summary.savingsContribution,
      monthlyExpenses: summary.expenses,
    });
  };

  const applyPreset = (preset) => {
    if (preset === 'trim_expenses') {
      const reducedExp = Math.round(summary.expenses * 0.85);
      const freed = summary.expenses - reducedExp;
      setInputs({
        cardRepayment: Math.min(summary.totalCardBalance, Math.round(Math.max(0, summary.budget.remaining) * 0.5) + freed),
        loanRepayment: 0,
        monthlySavingsContribution: summary.savingsContribution,
        monthlyExpenses: reducedExp,
      });
    } else if (preset === 'debt_sprint') {
      setInputs({
        cardRepayment: Math.min(summary.totalCardBalance, Math.round(Math.max(0, summary.budget.remaining) * 0.75 + summary.savingsContribution * 0.4)),
        loanRepayment: 0,
        monthlySavingsContribution: Math.round(summary.savingsContribution * 0.6),
        monthlyExpenses: summary.expenses,
      });
    } else if (preset === 'build_savings') {
      setInputs({
        cardRepayment: Math.min(summary.totalCardBalance, Math.round(Math.max(0, summary.budget.remaining) * 0.25)),
        loanRepayment: 0,
        monthlySavingsContribution: Math.round(summary.savingsContribution + Math.max(0, summary.budget.remaining) * 0.35),
        monthlyExpenses: summary.expenses,
      });
    }
  };

  const debtChartData = [
    {
      name: 'Credit Cards',
      Current: sim.current.totalCardBalance,
      Simulated: sim.simulated.totalCardBalance,
    },
    {
      name: 'Loans',
      Current: sim.current.totalLoanBalance,
      Simulated: sim.simulated.totalLoanBalance,
    },
    {
      name: 'Remaining Cash',
      Current: Math.max(0, sim.current.remainingCash),
      Simulated: Math.max(0, sim.simulated.remainingCash),
    },
    {
      name: 'Savings (1 Mo)',
      Current: sim.current.savingsAfter1Mo,
      Simulated: sim.simulated.savingsAfter1Mo,
    },
  ];

  const renderDelta = (val, type = 'currency', invertPositive = false) => {
    if (Math.abs(val) < 0.05) return <span className="text-muted">No change</span>;
    const isGood = invertPositive ? val < 0 : val > 0;
    const color = isGood ? 'var(--color-green-600)' : 'var(--color-red-600)';
    const sign = val > 0 ? '+' : '';
    const formatted =
      type === 'percent'
        ? `${sign}${val.toFixed(1)}%`
        : type === 'number'
          ? `${sign}${Math.round(val)}`
          : `${sign}${formatCurrency(val, currency)}`;
    return <strong style={{ color }} className="tabular-nums">{formatted}</strong>;
  };

  return (
    <AppLayout
      title="What-If Financial Simulator"
      subtitle="Model immediate impacts on utilization, debt, remaining cash, savings, and risk indicators"
    >
      {/* Preset Bar */}
      <div className="action-toolbar">
        <div className="action-group">
          <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--color-text-secondary)' }}>
            Quick Scenarios:
          </span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => applyPreset('trim_expenses')}>
            <Sparkles size={13} />
            Trim Expenses 15%
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => applyPreset('debt_sprint')}>
            Debt Sprint
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => applyPreset('build_savings')}>
            Boost Savings
          </button>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={handleReset}>
          <RotateCcw size={14} />
          Reset to Current
        </button>
      </div>

      {sim.simulated.isUnaffordable && (
        <div className="alert danger">
          <AlertTriangle size={18} className="alert-icon" />
          <div className="alert-content">
            <div className="alert-title">Simulated Scenario Exceeds Monthly Income</div>
            Remaining monthly cash falls to{' '}
            <strong>{formatCurrency(sim.simulated.remainingCash, currency)}</strong>. This shortfall
            would drain existing savings or require new borrowing.
          </div>
        </div>
      )}

      <div className="grid grid-1-2">
        {/* Input Controls */}
        <Card
          title="Adjust Scenario Variables"
          subtitle="Every slider updates all comparisons instantaneously."
          icon={SlidersHorizontal}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="form-group">
              <label className="form-label">
                Credit Card Repayment
                <span className="form-label-hint">
                  Max {formatCurrency(summary.totalCardBalance, currency)}
                </span>
              </label>
              <div className="input-wrapper">
                <span className="input-prefix">{symbol}</span>
                <input
                  type="number"
                  min="0"
                  max={summary.totalCardBalance}
                  step="500"
                  className="form-input has-prefix"
                  value={inputs.cardRepayment}
                  onChange={(e) => setInputs((p) => ({ ...p, cardRepayment: Math.max(0, Number(e.target.value) || 0) }))}
                />
              </div>
              <input
                type="range"
                className="range-slider"
                min="0"
                max={Math.max(summary.totalCardBalance, 1000)}
                step="500"
                value={Math.min(Math.max(summary.totalCardBalance, 1000), inputs.cardRepayment)}
                onChange={(e) => setInputs((p) => ({ ...p, cardRepayment: Number(e.target.value) }))}
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                Extra Loan Repayment
                <span className="form-label-hint">
                  Max {formatCurrency(summary.totalLoanOutstanding, currency)}
                </span>
              </label>
              <div className="input-wrapper">
                <span className="input-prefix">{symbol}</span>
                <input
                  type="number"
                  min="0"
                  max={summary.totalLoanOutstanding}
                  step="500"
                  className="form-input has-prefix"
                  value={inputs.loanRepayment}
                  onChange={(e) => setInputs((p) => ({ ...p, loanRepayment: Math.max(0, Number(e.target.value) || 0) }))}
                />
              </div>
              <input
                type="range"
                className="range-slider"
                min="0"
                max={Math.max(summary.totalLoanOutstanding, 1000)}
                step="500"
                value={Math.min(Math.max(summary.totalLoanOutstanding, 1000), inputs.loanRepayment)}
                onChange={(e) => setInputs((p) => ({ ...p, loanRepayment: Number(e.target.value) }))}
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                Monthly Savings Contribution
                <span className="form-label-hint">Current: {formatCurrency(summary.savingsContribution, currency)}</span>
              </label>
              <div className="input-wrapper">
                <span className="input-prefix">{symbol}</span>
                <input
                  type="number"
                  min="0"
                  step="500"
                  className="form-input has-prefix"
                  value={inputs.monthlySavingsContribution}
                  onChange={(e) =>
                    setInputs((p) => ({
                      ...p,
                      monthlySavingsContribution: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                />
              </div>
              <input
                type="range"
                className="range-slider"
                min="0"
                max={Math.max(summary.income * 0.6, summary.savingsContribution, 5000)}
                step="500"
                value={Math.min(Math.max(summary.income * 0.6, summary.savingsContribution, 5000), inputs.monthlySavingsContribution)}
                onChange={(e) =>
                  setInputs((p) => ({ ...p, monthlySavingsContribution: Number(e.target.value) }))
                }
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                Monthly Essential Expenses
                <span className="form-label-hint">Current: {formatCurrency(summary.expenses, currency)}</span>
              </label>
              <div className="input-wrapper">
                <span className="input-prefix">{symbol}</span>
                <input
                  type="number"
                  min="0"
                  step="500"
                  className="form-input has-prefix"
                  value={inputs.monthlyExpenses}
                  onChange={(e) =>
                    setInputs((p) => ({ ...p, monthlyExpenses: Math.max(0, Number(e.target.value) || 0) }))
                  }
                />
              </div>
              <input
                type="range"
                className="range-slider"
                min="0"
                max={Math.max(summary.income * 1.1, summary.expenses, 10000)}
                step="500"
                value={Math.min(Math.max(summary.income * 1.1, summary.expenses, 10000), inputs.monthlyExpenses)}
                onChange={(e) => setInputs((p) => ({ ...p, monthlyExpenses: Number(e.target.value) }))}
              />
            </div>
          </div>
        </Card>

        {/* Comparison Results */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <Card title="Current vs Simulated Comparison" subtitle="Side-by-side financial outcome with net deltas.">
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Metric</th>
                    <th className="num">Current</th>
                    <th className="num">Simulated</th>
                    <th className="num">Change</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="font-semibold">Credit Utilization</td>
                    <td className="num">{formatPercent(sim.current.utilization)}</td>
                    <td className="num font-bold">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <ArrowRight size={12} className="text-muted" />
                        {formatPercent(sim.simulated.utilization)}
                      </span>
                    </td>
                    <td className="num">{renderDelta(sim.deltas.utilization, 'percent', true)}</td>
                  </tr>
                  <tr>
                    <td className="font-semibold">Total Outstanding Debt</td>
                    <td className="num">{formatCurrency(sim.current.totalDebt, currency)}</td>
                    <td className="num font-bold">{formatCurrency(sim.simulated.totalDebt, currency)}</td>
                    <td className="num">{renderDelta(sim.deltas.totalDebt, 'currency', true)}</td>
                  </tr>
                  <tr>
                    <td className="font-semibold">Remaining Monthly Cash</td>
                    <td className="num">{formatCurrency(sim.current.remainingCash, currency)}</td>
                    <td
                      className="num font-bold"
                      style={{ color: sim.simulated.remainingCash < 0 ? 'var(--color-red-600)' : 'inherit' }}
                    >
                      {formatCurrency(sim.simulated.remainingCash, currency)}
                    </td>
                    <td className="num">{renderDelta(sim.deltas.remainingCash, 'currency')}</td>
                  </tr>
                  <tr>
                    <td className="font-semibold">Available Savings (After 1 Mo)</td>
                    <td className="num">{formatCurrency(sim.current.savingsAfter1Mo, currency)}</td>
                    <td className="num font-bold">{formatCurrency(sim.simulated.savingsAfter1Mo, currency)}</td>
                    <td className="num">{renderDelta(sim.deltas.savingsAfter1Mo, 'currency')}</td>
                  </tr>
                  <tr>
                    <td className="font-semibold">Emergency Buffer (Months)</td>
                    <td className="num">{sim.current.emergencyMonths.toFixed(1)} mo</td>
                    <td className="num font-bold">{sim.simulated.emergencyMonths.toFixed(1)} mo</td>
                    <td className="num">
                      {renderDelta(sim.simulated.emergencyMonths - sim.current.emergencyMonths, 'number')}
                    </td>
                  </tr>
                  <tr>
                    <td className="font-semibold">Rule-Based Health Index</td>
                    <td className="num">{sim.current.healthIndex}/100</td>
                    <td className="num font-bold">{sim.simulated.healthIndex}/100</td>
                    <td className="num">{renderDelta(sim.deltas.healthIndex, 'number')}</td>
                  </tr>
                  <tr>
                    <td className="font-semibold">Overall Risk Level</td>
                    <td className="num">
                      <Badge tone={sim.current.overallRiskLevel === 'critical' ? 'red' : sim.current.overallRiskLevel === 'high' || sim.current.overallRiskLevel === 'moderate' ? 'amber' : 'green'}>
                        {sim.current.overallRiskLevel.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="num">
                      <Badge tone={sim.simulated.overallRiskLevel === 'critical' ? 'red' : sim.simulated.overallRiskLevel === 'high' || sim.simulated.overallRiskLevel === 'moderate' ? 'amber' : 'green'}>
                        {sim.simulated.overallRiskLevel.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="num">
                      <span style={{ fontSize: 11.5, color: 'var(--color-text-muted)' }}>
                        {sim.simulated.riskCounts.critical + sim.simulated.riskCounts.high} urgent flags
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Card>

          <Card title="Visual Impact Chart" subtitle="Comparison of debt balances, remaining cash, and projected savings.">
            <div className="chart-container sm" style={{ height: 245 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={debtChartData} margin={{ top: 10, right: 12, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip content={<ChartTooltip currency={currency} />} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Current" fill="#94a3b8" radius={[5, 5, 0, 0]} maxBarSize={36} />
                  <Bar dataKey="Simulated" fill="#0d9488" radius={[5, 5, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
