import React, { useState, useMemo, useEffect } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Legend,
} from 'recharts';
import { Gauge, Target, CreditCard, ArrowRight, RotateCcw } from 'lucide-react';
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
import {
  calculateCreditUtilization,
  calculatePaydownForTarget,
  getUtilizationBand,
  simulateCardPaydownAllocation,
} from '../utils/calculations.js';
import { CURRENCY_CONFIG, formatCurrency, formatPercent } from '../utils/formatters.js';

const TARGET_PRESETS = [50, 30, 20, 10, 1];

export default function UtilizationOptimizer() {
  const { hasProfile, currency } = useCredit();
  const { summary } = useCreditMetrics();
  const [targetPct, setTargetPct] = useState(30);
  const [simPayment, setSimPayment] = useState(0);
  const [allocationStrategy, setAllocationStrategy] = useState('highest_utilization');

  const symbol = (CURRENCY_CONFIG[currency] || CURRENCY_CONFIG.INR).symbol;

  useEffect(() => {
    if (summary?.hasCards) {
      setSimPayment(Math.round(summary.paydownTo30));
    }
  }, [summary?.totalCardBalance, summary?.totalCardLimit, summary?.hasCards]);

  const targetNeeded = useMemo(() => {
    if (!summary?.hasCards) return 0;
    return calculatePaydownForTarget(summary.totalCardBalance, summary.totalCardLimit, targetPct);
  }, [summary, targetPct]);

  const allocatedCards = useMemo(() => {
    if (!summary?.hasCards) return [];
    return simulateCardPaydownAllocation(summary.cards, simPayment, allocationStrategy);
  }, [summary, simPayment, allocationStrategy]);

  if (!hasProfile || !summary) {
    return (
      <AppLayout
        title="Credit Utilization Optimizer"
        subtitle="Calculate individual & overall utilization and simulate target repayments"
      >
        <EmptyState />
      </AppLayout>
    );
  }

  if (!summary.hasCards) {
    return (
      <AppLayout
        title="Credit Utilization Optimizer"
        subtitle="Calculate individual & overall utilization and simulate target repayments"
      >
        <EmptyState
          icon={CreditCard}
          title="No Credit Cards Added Yet"
          description="Add one or more credit cards with their limits and current balances in your Financial Profile to unlock utilization calculations and paydown simulations."
          actionLabel="Add Credit Cards"
          actionTo="/profile"
        />
      </AppLayout>
    );
  }

  const effectivePayment = Math.min(summary.totalCardBalance, Math.max(0, Number(simPayment) || 0));
  const projectedBalance = Math.max(0, summary.totalCardBalance - effectivePayment);
  const projectedUtil = calculateCreditUtilization(projectedBalance, summary.totalCardLimit);
  const projectedBand = getUtilizationBand(projectedUtil);

  const comparisonData = allocatedCards.map((c) => ({
    name: c.name.length > 14 ? `${c.name.slice(0, 14)}…` : c.name,
    Before: Number(c.utilization.toFixed(1)),
    After: Number(c.newUtilization.toFixed(1)),
  }));

  const handleApplyTarget = (pct) => {
    setTargetPct(pct);
    const needed = calculatePaydownForTarget(summary.totalCardBalance, summary.totalCardLimit, pct);
    setSimPayment(Math.round(needed));
  };

  return (
    <AppLayout
      title="Credit Utilization Optimizer"
      subtitle="Formula: Total Credit Card Outstanding ÷ Total Credit Card Limit × 100"
    >
      <PrivacyBanner variant="disclaimer">
        <strong>Educational Guideline Note:</strong> Lower credit utilization may support stronger
        credit health and reduces revolving interest costs. The <strong>30% benchmark</strong> shown
        below is a widely cited general educational guideline—it is <strong>not</strong> a guaranteed
        credit score threshold.
      </PrivacyBanner>

      {/* Top Metrics */}
      <div className="grid grid-4">
        <StatCard
          label="Current Overall Utilization"
          value={formatPercent(summary.overallUtilization)}
          subtext={`${formatCurrency(summary.totalCardBalance, currency)} / ${formatCurrency(summary.totalCardLimit, currency)}`}
          icon={Gauge}
          iconTone={summary.utilizationBand.tone === 'red' ? 'red' : summary.utilizationBand.tone === 'amber' ? 'amber' : 'teal'}
          badgeText={summary.utilizationBand.label}
          badgeTone={summary.utilizationBand.tone}
        />
        <StatCard
          label={`Needed for ${targetPct}% Target`}
          value={formatCurrency(targetNeeded, currency)}
          subtext={targetNeeded > 0 ? 'Extra principal paydown' : 'Target already achieved'}
          icon={Target}
          iconTone={targetNeeded > 0 ? 'amber' : 'green'}
        />
        <StatCard
          label="Simulated Utilization"
          value={formatPercent(projectedUtil)}
          subtext={`After ${formatCurrency(effectivePayment, currency)} payment`}
          icon={Gauge}
          iconTone={projectedBand.tone === 'red' ? 'red' : projectedBand.tone === 'amber' ? 'amber' : 'green'}
          badgeText={projectedBand.label}
          badgeTone={projectedBand.tone}
        />
        <StatCard
          label="Utilization Reduction"
          value={`${(summary.overallUtilization - projectedUtil).toFixed(1)} pts`}
          subtext={`New balance: ${formatCurrency(projectedBalance, currency)}`}
          icon={CreditCard}
          iconTone="blue"
        />
      </div>

      {/* Visual Utilization Meter (Before vs After) */}
      <Card
        title="Overall Utilization Meter (Before vs After Simulation)"
        subtitle="Vertical dark marker indicates the 30% educational guideline."
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span className="font-semibold text-navy">Current Utilization</span>
              <span className="tabular-nums font-bold">
                {formatPercent(summary.overallUtilization)} ({formatCurrency(summary.totalCardBalance, currency)})
              </span>
            </div>
            <ProgressBar
              value={Math.min(100, summary.overallUtilization)}
              max={100}
              tone={summary.utilizationBand.tone === 'red' ? 'red' : summary.utilizationBand.tone === 'amber' ? 'amber' : 'teal'}
              size="lg"
              benchmark={30}
              benchmarkTitle="30% educational guideline"
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span className="font-semibold text-teal">After Simulated Repayment</span>
              <span className="tabular-nums font-bold text-teal">
                {formatPercent(projectedUtil)} ({formatCurrency(projectedBalance, currency)})
              </span>
            </div>
            <ProgressBar
              value={Math.min(100, projectedUtil)}
              max={100}
              tone={projectedBand.tone === 'red' ? 'red' : projectedBand.tone === 'amber' ? 'amber' : 'green'}
              size="lg"
              benchmark={30}
              benchmarkTitle="30% educational guideline"
            />
          </div>
          <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
            Scale 0%–100% · Formula applied:{' '}
            <code>
              {formatCurrency(projectedBalance, currency)} ÷ {formatCurrency(summary.totalCardLimit, currency)} × 100 = {formatPercent(projectedUtil)}
            </code>
          </div>
        </div>
      </Card>

      {/* Interactive Controls */}
      <div className="grid grid-2">
        <Card
          title="Interactive Target & Payment Simulator"
          subtitle="Pick a utilization target preset or simulate a custom repayment amount."
          headerAction={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => handleApplyTarget(30)}
            >
              <RotateCcw size={13} />
              Reset to 30%
            </button>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="form-group">
              <label className="form-label">Select Utilization Target Guideline</label>
              <div className="pill-tabs">
                {TARGET_PRESETS.map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    className={`pill-tab ${targetPct === pct ? 'active' : ''}`}
                    onClick={() => handleApplyTarget(pct)}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
              <span className="form-help">
                To reach {targetPct}% overall utilization, you would need to pay down{' '}
                <strong>{formatCurrency(targetNeeded, currency)}</strong> (assuming no new spends).
              </span>
            </div>

            <div className="form-group">
              <label className="form-label">
                Simulated Repayment Amount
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
                  value={simPayment}
                  onChange={(e) => setSimPayment(Math.max(0, Number(e.target.value) || 0))}
                />
              </div>
              <input
                type="range"
                className="range-slider"
                min="0"
                max={summary.totalCardBalance || 100}
                step="500"
                value={effectivePayment}
                onChange={(e) => setSimPayment(Number(e.target.value))}
                style={{ marginTop: 8 }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Card Paydown Allocation Order</label>
              <select
                className="form-select"
                value={allocationStrategy}
                onChange={(e) => setAllocationStrategy(e.target.value)}
              >
                <option value="highest_utilization">Highest Utilization % First</option>
                <option value="highest_apr">Highest APR % First (Avalanche)</option>
                <option value="snowball">Lowest Balance First (Snowball)</option>
              </select>
            </div>
          </div>
        </Card>

        <Card
          title="Before vs After by Card"
          subtitle="Visual comparison of each credit card’s utilization percentage."
        >
          <div className="chart-container sm" style={{ height: 265 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 10, right: 12, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis unit="%" domain={[0, (max) => Math.max(100, Math.ceil(max / 10) * 10)]} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip content={<ChartTooltip valueType="percent" />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <ReferenceLine y={30} stroke="#0d9488" strokeDasharray="4 4" strokeWidth={2} />
                <Bar dataKey="Before" fill="#94a3b8" radius={[5, 5, 0, 0]} maxBarSize={36} />
                <Bar dataKey="After" fill="#0d9488" radius={[5, 5, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Individual Card Table */}
      <Card
        title="Individual Card Utilization Breakdown"
        subtitle="Simulated allocation of your payment across active cards."
      >
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Credit Card</th>
                <th className="num">Limit</th>
                <th className="num">Current Balance</th>
                <th className="num">Current Util</th>
                <th className="num">Simulated Pay</th>
                <th className="num">New Balance</th>
                <th className="num">New Util</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {allocatedCards.map((card) => {
                const newBand = getUtilizationBand(card.newUtilization);
                return (
                  <tr key={card.id}>
                    <td>
                      <div className="font-semibold text-navy">{card.name}</div>
                      {card.apr > 0 && (
                        <div style={{ fontSize: 11.5, color: 'var(--color-text-muted)' }}>
                          APR: {card.apr}%
                        </div>
                      )}
                    </td>
                    <td className="num">{formatCurrency(card.limit, currency)}</td>
                    <td className="num">{formatCurrency(card.balance, currency)}</td>
                    <td className="num font-semibold">{formatPercent(card.utilization)}</td>
                    <td className="num text-teal font-semibold">
                      {card.paid > 0 ? `-${formatCurrency(card.paid, currency)}` : '—'}
                    </td>
                    <td className="num font-semibold">{formatCurrency(card.newBalance, currency)}</td>
                    <td className="num">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 700 }}>
                        <ArrowRight size={12} style={{ color: 'var(--color-text-muted)' }} />
                        {formatPercent(card.newUtilization)}
                      </span>
                    </td>
                    <td>
                      <Badge tone={newBand.tone}>{newBand.label}</Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </AppLayout>
  );
}
