import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Info,
  ArrowRight,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout.jsx';
import Card from '../components/common/Card.jsx';
import Badge from '../components/common/Badge.jsx';
import ProgressBar from '../components/common/ProgressBar.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import PrivacyBanner from '../components/common/PrivacyBanner.jsx';
import { useCredit } from '../context/CreditContext.jsx';
import { useCreditMetrics } from '../hooks/useCreditMetrics.js';

const SEVERITY_CONFIG = {
  critical: { label: 'Critical', tone: 'red', icon: XCircle },
  high: { label: 'High', tone: 'red', icon: AlertTriangle },
  moderate: { label: 'Moderate', tone: 'amber', icon: Info },
  low: { label: 'Low Risk', tone: 'green', icon: CheckCircle2 },
};

export default function CreditAnalyzer() {
  const { hasProfile } = useCredit();
  const { riskReport } = useCreditMetrics();
  const [filter, setFilter] = useState('all');

  if (!hasProfile || !riskReport) {
    return (
      <AppLayout
        title="Credit Health Analyzer"
        subtitle="Transparent rule-based evaluation across six financial risk dimensions"
      >
        <EmptyState />
      </AppLayout>
    );
  }

  const visibleFindings =
    filter === 'all'
      ? riskReport.findings
      : riskReport.findings.filter((f) => f.severity === filter);

  return (
    <AppLayout
      title="Credit Health Analyzer"
      subtitle="Transparent rule-based evaluation across six financial risk dimensions"
    >
      <PrivacyBanner variant="disclaimer">
        <strong>Rule-Based Educational Notice:</strong> These findings are produced by transparent
        deterministic rules in JavaScript. They highlight common financial risk factors and do{' '}
        <strong>not</strong> claim to reproduce the official CIBIL or any credit bureau scoring
        algorithm.
      </PrivacyBanner>

      {/* Summary Banner */}
      <div className="grid grid-2-1">
        <Card compact>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <ShieldAlert size={22} style={{ color: 'var(--color-navy-900)' }} />
                <div>
                  <h2 style={{ fontSize: 17, color: 'var(--color-navy-900)' }}>
                    Overall Risk Profile:{' '}
                    <span
                      style={{
                        color:
                          riskReport.overallLevel === 'critical'
                            ? 'var(--color-red-600)'
                            : riskReport.overallLevel === 'high' || riskReport.overallLevel === 'moderate'
                              ? 'var(--color-amber-600)'
                              : 'var(--color-green-600)',
                      }}
                    >
                      {riskReport.overallLevel.charAt(0).toUpperCase() +
                        riskReport.overallLevel.slice(1)}
                    </span>
                  </h2>
                  <p style={{ fontSize: 12.5, color: 'var(--color-text-secondary)' }}>
                    Educational financial health rule index: <strong>{riskReport.healthIndex}/100</strong>
                  </p>
                </div>
              </div>
              <Link to="/recovery-plan" className="btn btn-primary btn-sm">
                View Recovery Plan
                <ArrowRight size={14} />
              </Link>
            </div>
            <ProgressBar
              value={riskReport.healthIndex}
              max={100}
              tone={
                riskReport.healthIndex >= 75
                  ? 'green'
                  : riskReport.healthIndex >= 50
                    ? 'amber'
                    : 'red'
              }
              size="lg"
            />
          </div>
        </Card>

        <Card compact>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
            <div className="dynamic-item-card" style={{ padding: 10, gap: 2 }}>
              <span style={{ fontSize: 11.5, color: 'var(--color-red-700)', fontWeight: 600 }}>Critical</span>
              <strong style={{ fontSize: 20, color: 'var(--color-red-700)' }}>{riskReport.counts.critical}</strong>
            </div>
            <div className="dynamic-item-card" style={{ padding: 10, gap: 2 }}>
              <span style={{ fontSize: 11.5, color: '#c2410c', fontWeight: 600 }}>High</span>
              <strong style={{ fontSize: 20, color: '#c2410c' }}>{riskReport.counts.high}</strong>
            </div>
            <div className="dynamic-item-card" style={{ padding: 10, gap: 2 }}>
              <span style={{ fontSize: 11.5, color: 'var(--color-amber-700)', fontWeight: 600 }}>Moderate</span>
              <strong style={{ fontSize: 20, color: 'var(--color-amber-700)' }}>{riskReport.counts.moderate}</strong>
            </div>
            <div className="dynamic-item-card" style={{ padding: 10, gap: 2 }}>
              <span style={{ fontSize: 11.5, color: 'var(--color-green-700)', fontWeight: 600 }}>Low Risk</span>
              <strong style={{ fontSize: 20, color: 'var(--color-green-700)' }}>{riskReport.counts.low}</strong>
            </div>
          </div>
        </Card>
      </div>

      {/* Filter Toolbar */}
      <div className="action-toolbar">
        <div className="pill-tabs" role="tablist" aria-label="Filter findings by severity">
          {[
            { id: 'all', label: `All (${riskReport.findings.length})` },
            { id: 'critical', label: `Critical (${riskReport.counts.critical})` },
            { id: 'high', label: `High (${riskReport.counts.high})` },
            { id: 'moderate', label: `Moderate (${riskReport.counts.moderate})` },
            { id: 'low', label: `Low (${riskReport.counts.low})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              className={`pill-tab ${filter === tab.id ? 'active' : ''}`}
              onClick={() => setFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <Link to="/profile" className="btn btn-secondary btn-sm">
          Update Financial Profile
        </Link>
      </div>

      {/* Risk Findings Cards */}
      {visibleFindings.length === 0 ? (
        <Card>
          <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--color-text-muted)' }}>
            No findings match the &ldquo;{filter}&rdquo; severity filter.
          </div>
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {visibleFindings.map((finding) => {
            const cfg = SEVERITY_CONFIG[finding.severity] || SEVERITY_CONFIG.low;
            return (
              <article key={finding.id} className={`risk-card ${finding.severity}`}>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <h3 style={{ fontSize: 16, color: 'var(--color-navy-900)' }}>
                        {finding.category}
                      </h3>
                      <Badge tone={cfg.tone} icon={cfg.icon}>
                        {cfg.label}
                      </Badge>
                      <Badge tone="navy">{finding.metricLabel}</Badge>
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--color-text-muted)', marginTop: 4 }}>
                      Rule Basis: {finding.ruleBasis}
                    </div>
                  </div>
                </div>

                <div className="risk-detail-grid">
                  <div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--color-text-muted)', marginBottom: 4 }}>
                      Explanation
                    </div>
                    <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', lineHeight: 1.55 }}>
                      {finding.explanation}
                    </p>
                  </div>
                  <div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--color-text-muted)', marginBottom: 4 }}>
                      Why It Matters
                    </div>
                    <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', lineHeight: 1.55 }}>
                      {finding.whyItMatters}
                    </p>
                  </div>
                  <div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--color-teal-700)', marginBottom: 4 }}>
                      Suggested Action
                    </div>
                    <p style={{ fontSize: 13, color: 'var(--color-text-primary)', lineHeight: 1.55, fontWeight: 500 }}>
                      {finding.suggestedAction}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </AppLayout>
  );
}
