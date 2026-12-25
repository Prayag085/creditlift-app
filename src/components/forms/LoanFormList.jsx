import React from 'react';
import { Landmark, Plus, Trash2 } from 'lucide-react';
import { CURRENCY_CONFIG } from '../../utils/formatters.js';

export default function LoanFormList({ loans, onChange, errors = {}, currency = 'INR' }) {
  const symbol = (CURRENCY_CONFIG[currency] || CURRENCY_CONFIG.INR).symbol;

  const handleAddLoan = () => {
    onChange([
      ...loans,
      {
        id: `loan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: '',
        type: 'unsecured',
        outstanding: '',
        emi: '',
        interestRate: '',
      },
    ]);
  };

  const handleRemoveLoan = (id) => {
    onChange(loans.filter((l) => l.id !== id));
  };

  const handleFieldChange = (id, field, value) => {
    onChange(loans.map((l) => (l.id === id ? { ...l, [field]: value } : l)));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {loans.length === 0 ? (
        <div
          style={{
            padding: '18px 16px',
            borderRadius: 'var(--radius-md)',
            border: '1px dashed var(--color-border-strong)',
            background: 'var(--color-surface-muted)',
            fontSize: 13,
            color: 'var(--color-text-secondary)',
            textAlign: 'center',
          }}
        >
          No active loans added. Add secured (home, auto) or unsecured (personal, education) loans to analyze credit mix and total debt.
        </div>
      ) : (
        loans.map((loan, idx) => {
          const lErr = errors[loan.id] || {};
          return (
            <div key={loan.id} className="dynamic-item-card">
              <div className="dynamic-item-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Landmark size={16} style={{ color: 'var(--color-navy-800)' }} />
                  <strong style={{ fontSize: 13, color: 'var(--color-navy-900)' }}>
                    Loan {idx + 1}
                  </strong>
                  <span className={`badge ${loan.type === 'secured' ? 'teal' : 'amber'}`}>
                    {loan.type === 'secured' ? 'Secured' : 'Unsecured'}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => handleRemoveLoan(loan.id)}
                  aria-label={`Remove loan ${idx + 1}`}
                >
                  <Trash2 size={13} />
                  Remove
                </button>
              </div>

              <div className="form-grid-3">
                <div className="form-group">
                  <label className="form-label">Loan Name / Label</label>
                  <input
                    type="text"
                    className={`form-input ${lErr.name ? 'error' : ''}`}
                    placeholder="e.g., Personal Loan"
                    value={loan.name}
                    onChange={(e) => handleFieldChange(loan.id, 'name', e.target.value)}
                  />
                  {lErr.name && <span className="form-error">{lErr.name}</span>}
                </div>

                <div className="form-group">
                  <label className="form-label">Loan Type</label>
                  <select
                    className="form-select"
                    value={loan.type}
                    onChange={(e) => handleFieldChange(loan.id, 'type', e.target.value)}
                  >
                    <option value="unsecured">Unsecured (Personal / Education)</option>
                    <option value="secured">Secured (Home / Auto / Gold)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Outstanding Principal</label>
                  <div className="input-wrapper">
                    <span className="input-prefix">{symbol}</span>
                    <input
                      type="number"
                      min="0"
                      step="500"
                      className={`form-input has-prefix ${lErr.outstanding ? 'error' : ''}`}
                      placeholder="150000"
                      value={loan.outstanding}
                      onChange={(e) => handleFieldChange(loan.id, 'outstanding', e.target.value)}
                    />
                  </div>
                  {lErr.outstanding && <span className="form-error">{lErr.outstanding}</span>}
                </div>

                <div className="form-group">
                  <label className="form-label">
                    Monthly EMI
                    <span className="form-label-hint">Optional</span>
                  </label>
                  <div className="input-wrapper">
                    <span className="input-prefix">{symbol}</span>
                    <input
                      type="number"
                      min="0"
                      step="100"
                      className={`form-input has-prefix ${lErr.emi ? 'error' : ''}`}
                      placeholder="6500"
                      value={loan.emi}
                      onChange={(e) => handleFieldChange(loan.id, 'emi', e.target.value)}
                    />
                  </div>
                  {lErr.emi && <span className="form-error">{lErr.emi}</span>}
                </div>

                <div className="form-group">
                  <label className="form-label">
                    Interest Rate (%)
                    <span className="form-label-hint">Optional</span>
                  </label>
                  <div className="input-wrapper">
                    <input
                      type="number"
                      min="0"
                      max="60"
                      step="0.1"
                      className={`form-input has-suffix ${lErr.interestRate ? 'error' : ''}`}
                      placeholder="12.5"
                      value={loan.interestRate}
                      onChange={(e) => handleFieldChange(loan.id, 'interestRate', e.target.value)}
                    />
                    <span className="input-suffix">%</span>
                  </div>
                  {lErr.interestRate && <span className="form-error">{lErr.interestRate}</span>}
                </div>
              </div>
            </div>
          );
        })
      )}

      <div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={handleAddLoan}>
          <Plus size={15} />
          Add Active Loan
        </button>
      </div>
    </div>
  );
}
