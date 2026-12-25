import React, { useState } from 'react';
import { Check, ListChecks, Calendar, Target, RotateCcw } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout.jsx';
import Card from '../components/common/Card.jsx';
import Badge from '../components/common/Badge.jsx';
import ProgressBar from '../components/common/ProgressBar.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import { useCredit } from '../context/CreditContext.jsx';
import { useCreditMetrics } from '../hooks/useCreditMetrics.js';

const PRIORITY_TONE = {
  Critical: 'red',
  High: 'amber',
  Moderate: 'blue',
  Maintenance: 'teal',
};

export default function RecoveryPlan() {
  const { hasProfile, completedTasks, toggleTaskCompleted, showToast } = useCredit();
  const { recoveryTasks } = useCreditMetrics();
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterCadence, setFilterCadence] = useState('all');

  if (!hasProfile) {
    return (
      <AppLayout
        title="Personalized Credit Recovery Plan"
        subtitle="Tailored, prioritized tasks generated directly from your financial profile"
      >
        <EmptyState />
      </AppLayout>
    );
  }

  const completedCount = recoveryTasks.filter((t) => completedTasks[t.id]).length;
  const pctComplete =
    recoveryTasks.length > 0 ? Math.round((completedCount / recoveryTasks.length) * 100) : 0;

  const filteredTasks = recoveryTasks.filter((t) => {
    const done = Boolean(completedTasks[t.id]);
    if (filterStatus === 'pending' && done) return false;
    if (filterStatus === 'completed' && !done) return false;
    if (filterCadence !== 'all' && t.cadence.toLowerCase() !== filterCadence) return false;
    return true;
  });

  const handleResetProgress = () => {
    recoveryTasks.forEach((t) => {
      if (completedTasks[t.id]) toggleTaskCompleted(t.id);
    });
    showToast('Recovery plan checkmarks reset.', 'warning');
  };

  return (
    <AppLayout
      title="Personalized Credit Recovery Plan"
      subtitle="Prioritized action steps customized to your utilization, payment history, DTI, and savings"
    >
      {/* Completion Header */}
      <Card>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div className="stat-icon teal" style={{ width: 44, height: 44 }}>
                <ListChecks size={22} />
              </div>
              <div>
                <h2 style={{ fontSize: 18, color: 'var(--color-navy-900)' }}>
                  {pctComplete}% Complete ({completedCount} of {recoveryTasks.length} Tasks)
                </h2>
                <p style={{ fontSize: 12.5, color: 'var(--color-text-secondary)' }}>
                  Tasks are dynamically generated from your risk analysis and ordered by priority. Progress is saved in LocalStorage.
                </p>
              </div>
            </div>
            {completedCount > 0 && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={handleResetProgress}>
                <RotateCcw size={14} />
                Reset Checkmarks
              </button>
            )}
          </div>
          <ProgressBar value={pctComplete} max={100} tone={pctComplete === 100 ? 'green' : 'teal'} size="lg" />
        </div>
      </Card>

      {/* Filters */}
      <div className="action-toolbar">
        <div className="pill-tabs">
          {[
            { id: 'all', label: `All (${recoveryTasks.length})` },
            { id: 'pending', label: `Pending (${recoveryTasks.length - completedCount})` },
            { id: 'completed', label: `Completed (${completedCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`pill-tab ${filterStatus === tab.id ? 'active' : ''}`}
              onClick={() => setFilterStatus(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="pill-tabs">
          {[
            { id: 'all', label: 'All Cadences' },
            { id: 'weekly', label: 'Weekly' },
            { id: 'monthly', label: 'Monthly' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`pill-tab ${filterCadence === tab.id ? 'active' : ''}`}
              onClick={() => setFilterCadence(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Task Checklist */}
      {filteredTasks.length === 0 ? (
        <Card>
          <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--color-text-muted)' }}>
            No recovery tasks match the selected filters.
          </div>
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filteredTasks.map((task) => {
            const isDone = Boolean(completedTasks[task.id]);
            return (
              <div key={task.id} className={`task-item ${isDone ? 'completed' : ''}`}>
                <button
                  type="button"
                  className={`task-checkbox ${isDone ? 'checked' : ''}`}
                  onClick={() => toggleTaskCompleted(task.id)}
                  aria-label={`Mark "${task.title}" as ${isDone ? 'incomplete' : 'complete'}`}
                  aria-pressed={isDone}
                >
                  {isDone && <Check size={13} strokeWidth={3} />}
                </button>

                <div className="task-content">
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <span className="task-title">{task.title}</span>
                    <Badge tone={PRIORITY_TONE[task.priority] || 'neutral'}>{task.priority}</Badge>
                    <Badge tone="navy" icon={Calendar}>{task.cadence}</Badge>
                    <Badge tone="neutral">{task.category}</Badge>
                  </div>

                  <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', marginBottom: 8 }}>
                    <strong style={{ color: 'var(--color-navy-900)' }}>Why this is in your plan:</strong>{' '}
                    {task.whyForYou}
                  </p>

                  <ul style={{ margin: '0 0 8px 18px', padding: 0, fontSize: 12.8, color: 'var(--color-text-secondary)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {task.actionSteps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ul>

                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--color-teal-700)', fontWeight: 600 }}>
                    <Target size={13} />
                    Target: {task.metricTarget}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AppLayout>
  );
}
