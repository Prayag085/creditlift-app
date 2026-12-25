import React from 'react';
import { CreditCard, Plus, Trash2 } from 'lucide-react';
import { CURRENCY_CONFIG } from '../../utils/formatters.js';

export default function CreditCardFormList({ cards, onChange, errors = {}, currency = 'INR' }) {
  const symbol = (CURRENCY_CONFIG[currency] || CURRENCY_CONFIG.INR).symbol;

  const handleAddCard = () => {
    onChange([
      ...cards,
      {
        id: `card-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: '',
        limit: '',
        balance: '',
        apr: '',
      },
    ]);
  };

  const handleRemoveCard = (id) => {
    onChange(cards.filter((c) => c.id !== id));
  };

  const handleFieldChange = (id, field, value) => {
    onChange(cards.map((c) => (c.id === id ? { ...c, [field]: value } : c)));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {cards.length === 0 ? (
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
          No credit cards added. Click &ldquo;Add Credit Card&rdquo; below to include cards in utilization analysis.
        </div>
      ) : (
        cards.map((card, idx) => {
          const cErr = errors[card.id] || {};
          const limitNum = Number(card.limit) || 0;
          const balNum = Number(card.balance) || 0;
          const utilPreview = limitNum > 0 ? ((balNum / limitNum) * 100).toFixed(1) : null;

          return (
            <div key={card.id} className="dynamic-item-card">
              <div className="dynamic-item-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <CreditCard size={16} style={{ color: 'var(--color-navy-800)' }} />
                  <strong style={{ fontSize: 13, color: 'var(--color-navy-900)' }}>
                    Credit Card {idx + 1}
                  </strong>
                  {utilPreview !== null && (
                    <span
                      className={`badge ${
                        Number(utilPreview) > 50
                          ? 'red'
                          : Number(utilPreview) > 30
                            ? 'amber'
                            : 'teal'
                      }`}
                    >
                      {utilPreview}% util
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => handleRemoveCard(card.id)}
                  aria-label={`Remove credit card ${idx + 1}`}
                >
                  <Trash2 size={13} />
                  Remove
                </button>
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Card Name / Label</label>
                  <input
                    type="text"
                    className={`form-input ${cErr.name ? 'error' : ''}`}
                    placeholder="e.g., Rewards Platinum Card"
                    value={card.name}
                    onChange={(e) => handleFieldChange(card.id, 'name', e.target.value)}
                  />
                  {cErr.name && <span className="form-error">{cErr.name}</span>}
                </div>

                <div className="form-group">
                  <label className="form-label">
                    Credit Limit
                    <span className="form-label-hint">Required</span>
                  </label>
                  <div className="input-wrapper">
                    <span className="input-prefix">{symbol}</span>
                    <input
                      type="number"
                      min="0"
                      step="100"
                      className={`form-input has-prefix ${cErr.limit ? 'error' : ''}`}
                      placeholder="100000"
                      value={card.limit}
                      onChange={(e) => handleFieldChange(card.id, 'limit', e.target.value)}
                    />
                  </div>
                  {cErr.limit && <span className="form-error">{cErr.limit}</span>}
                </div>

                <div className="form-group">
                  <label className="form-label">
                    Current Outstanding Balance
                    <span className="form-label-hint">Required</span>
                  </label>
                  <div className="input-wrapper">
                    <span className="input-prefix">{symbol}</span>
                    <input
                      type="number"
                      min="0"
                      step="100"
                      className={`form-input has-prefix ${cErr.balance ? 'error' : ''}`}
                      placeholder="25000"
                      value={card.balance}
                      onChange={(e) => handleFieldChange(card.id, 'balance', e.target.value)}
                    />
                  </div>
                  {cErr.balance && <span className="form-error">{cErr.balance}</span>}
                  {!cErr.balance && limitNum > 0 && balNum > limitNum && (
                    <span className="form-help" style={{ color: 'var(--color-amber-700)' }}>
                      Note: Balance exceeds credit limit (over-limit utilization).
                    </span>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label">
                    Annual Interest Rate (APR %)
                    <span className="form-label-hint">Optional</span>
                  </label>
                  <div className="input-wrapper">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      className={`form-input has-suffix ${cErr.apr ? 'error' : ''}`}
                      placeholder="36"
                      value={card.apr}
                      onChange={(e) => handleFieldChange(card.id, 'apr', e.target.value)}
                    />
                    <span className="input-suffix">%</span>
                  </div>
                  {cErr.apr && <span className="form-error">{cErr.apr}</span>}
                </div>
              </div>
            </div>
          );
        })
      )}

      <div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={handleAddCard}>
          <Plus size={15} />
          Add Credit Card
        </button>
      </div>
    </div>
  );
}
