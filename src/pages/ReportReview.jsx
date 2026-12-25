import React, { useState } from 'react';
import {
  FileSearch,
  AlertTriangle,
  Check,
  Plus,
  Trash2,
  ClipboardList,
  ShieldCheck,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout.jsx';
import Card from '../components/common/Card.jsx';
import Badge from '../components/common/Badge.jsx';
import PrivacyBanner from '../components/common/PrivacyBanner.jsx';
import { useCredit } from '../context/CreditContext.jsx';
import { REPORT_REVIEW_ITEMS } from '../data/reportReviewTemplate.js';

export default function ReportReview() {
  const {
    reportReview,
    toggleReportCheckItem,
    addReportNote,
    updateReportNoteStatus,
    deleteReportNote,
  } = useCredit();

  const [category, setCategory] = useState(REPORT_REVIEW_ITEMS[0].category);
  const [accountName, setAccountName] = useState('');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState('high');
  const [formError, setFormError] = useState('');

  const checkedMap = reportReview.checkedItems || {};
  const notes = reportReview.notes || [];
  const flaggedItems = REPORT_REVIEW_ITEMS.filter((item) => checkedMap[item.id]);

  const handleAddNote = (e) => {
    e.preventDefault();
    if (!accountName.trim() || !description.trim()) {
      setFormError('Please enter both an account/lender reference and a short description.');
      return;
    }
    setFormError('');
    addReportNote({
      category,
      accountName: accountName.trim(),
      description: description.trim(),
      severity,
      status: 'Open',
    });
    setAccountName('');
    setDescription('');
  };

  return (
    <AppLayout
      title="Credit Report Error Review"
      subtitle="Guided manual checklist to flag possible discrepancies and prepare dispute notes"
    >
      <PrivacyBanner variant="disclaimer">
        <strong>Self-Review Tool Notice:</strong> This tool does <strong>not</strong> connect to
        CIBIL, Experian, Equifax, or CRIF, and cannot directly verify official credit bureau records.
        Download your report from an authorized bureau portal and use this page to organize notes
        without entering real account numbers or identity IDs.
      </PrivacyBanner>

      {/* Summary Banner */}
      <div className="grid grid-3">
        <Card compact>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="stat-icon navy">
              <ClipboardList size={18} />
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--color-text-muted)', fontWeight: 600 }}>
                Categories Reviewed
              </div>
              <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--color-navy-900)' }}>
                {REPORT_REVIEW_ITEMS.length}
              </div>
            </div>
          </div>
        </Card>
        <Card compact>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className={`stat-icon ${flaggedItems.length > 0 ? 'amber' : 'teal'}`}>
              <AlertTriangle size={18} />
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--color-text-muted)', fontWeight: 600 }}>
                Possible Discrepancies Flagged
              </div>
              <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--color-navy-900)' }}>
                {flaggedItems.length}
              </div>
            </div>
          </div>
        </Card>
        <Card compact>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="stat-icon blue">
              <FileSearch size={18} />
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--color-text-muted)', fontWeight: 600 }}>
                Saved Dispute Notes
              </div>
              <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--color-navy-900)' }}>
                {notes.length}
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* 6-Point Guided Checklist */}
      <Card
        title="6-Point Credit Report Inspection Checklist"
        subtitle="Check any item where your official report looks inaccurate or unfamiliar."
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {REPORT_REVIEW_ITEMS.map((item) => {
            const isFlagged = Boolean(checkedMap[item.id]);
            return (
              <div
                key={item.id}
                className="task-item"
                style={{
                  borderColor: isFlagged ? 'var(--color-amber-600)' : 'var(--color-border)',
                  background: isFlagged ? 'var(--color-amber-50)' : 'var(--color-white)',
                }}
              >
                <button
                  type="button"
                  className={`task-checkbox ${isFlagged ? 'checked' : ''}`}
                  style={isFlagged ? { background: 'var(--color-amber-600)', borderColor: 'var(--color-amber-600)' } : {}}
                  onClick={() => toggleReportCheckItem(item.id)}
                  aria-pressed={isFlagged}
                  aria-label={`Flag ${item.category}`}
                >
                  {isFlagged && <Check size={13} strokeWidth={3} />}
                </button>
                <div className="task-content">
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <strong style={{ fontSize: 14, color: 'var(--color-navy-900)' }}>
                      {item.category}
                    </strong>
                    <Badge tone={item.severity === 'critical' ? 'red' : item.severity === 'high' ? 'amber' : 'blue'}>
                      {item.severity} priority
                    </Badge>
                    {isFlagged && <Badge tone="amber">Flagged for Dispute Review</Badge>}
                  </div>
                  <p style={{ fontSize: 13, fontWeight: 500, color: 'var(--color-text-primary)', marginBottom: 5 }}>
                    {item.question}
                  </p>
                  <p style={{ fontSize: 12.5, color: 'var(--color-text-secondary)', marginBottom: 8 }}>
                    <strong>Why it matters:</strong> {item.whyItMatters}
                  </p>
                  {isFlagged && (
                    <div style={{ padding: 12, borderRadius: 'var(--radius-md)', background: 'var(--color-white)', border: '1px solid var(--color-amber-100)', fontSize: 12.5 }}>
                      <div style={{ fontWeight: 700, color: 'var(--color-navy-900)', marginBottom: 5 }}>
                        Recommended Dispute Steps:
                      </div>
                      <ol style={{ margin: '0 0 8px 18px', padding: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
                        {item.disputeSteps.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ol>
                      <div style={{ color: 'var(--color-teal-700)', fontWeight: 600 }}>
                        Evidence Tip: {item.evidenceTip}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Manual Discrepancy Log */}
      <div className="grid grid-1-2">
        <Card
          title="Log a Potential Discrepancy"
          subtitle="Saved locally so you can keep notes ready before contacting your lender."
        >
          <form onSubmit={handleAddNote} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
            <div className="form-group">
              <label className="form-label">Discrepancy Category</label>
              <select
                className="form-select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {REPORT_REVIEW_ITEMS.map((item) => (
                  <option key={item.id} value={item.category}>
                    {item.category}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Lender / Account Label (Non-Sensitive)</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g., XYZ Bank Personal Loan (ending XX)"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Priority Level</label>
              <select
                className="form-select"
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
              >
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="moderate">Moderate</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">What Looks Incorrect?</label>
              <textarea
                rows="3"
                className="form-textarea"
                placeholder="Describe the discrepancy and date observed (avoid ID/account numbers)."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {formError && <span className="form-error">{formError}</span>}

            <button type="submit" className="btn btn-primary btn-sm">
              <Plus size={15} />
              Add Discrepancy Note
            </button>
          </form>
        </Card>

        <Card
          title="Your Dispute Review Log"
          subtitle="Track items you plan to verify with lenders or official credit bureaus."
        >
          {notes.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--color-text-muted)' }}>
              <ShieldCheck size={28} style={{ margin: '0 auto 8px', color: 'var(--color-teal-600)' }} />
              <div style={{ fontWeight: 600, color: 'var(--color-navy-900)', marginBottom: 4 }}>
                No discrepancies logged yet
              </div>
              <p style={{ fontSize: 12.5 }}>
                Flag checklist items above or log specific issues on the left to build a dispute preparation list.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {notes.map((note) => (
                <div key={note.id} className="dynamic-item-card" style={{ gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: 13.5, color: 'var(--color-navy-900)' }}>
                          {note.accountName}
                        </strong>
                        <Badge tone={note.severity === 'critical' ? 'red' : note.severity === 'high' ? 'amber' : 'blue'}>
                          {note.severity}
                        </Badge>
                        <Badge tone="navy">{note.category}</Badge>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <select
                        className="form-select"
                        style={{ padding: '4px 8px', fontSize: 12, width: 'auto' }}
                        value={note.status}
                        onChange={(e) => updateReportNoteStatus(note.id, e.target.value)}
                      >
                        <option value="Open">Open</option>
                        <option value="Dispute Raised">Dispute Raised</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        style={{ padding: '5px 8px' }}
                        onClick={() => deleteReportNote(note.id)}
                        aria-label="Delete discrepancy note"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                  <p style={{ fontSize: 12.8, color: 'var(--color-text-secondary)' }}>
                    {note.description}
                  </p>
                  <div style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>
                    Logged {new Date(note.createdAt).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </AppLayout>
  );
}
