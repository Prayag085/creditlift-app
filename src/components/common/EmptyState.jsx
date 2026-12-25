import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FilePlus2, Sparkles } from 'lucide-react';
import { useCredit } from '../../context/CreditContext.jsx';

export default function EmptyState({
  icon: Icon = FilePlus2,
  title = 'No Financial Profile Yet',
  description = 'Enter your monthly income, expenses, credit cards, and loans to unlock live calculations, risk analysis, and personalized repayment planning—or load our illustrative demo profile to explore immediately.',
  showActions = true,
  actionLabel = 'Complete Financial Profile',
  actionTo = '/profile',
}) {
  const navigate = useNavigate();
  const { loadDemoData } = useCredit();

  return (
    <div className="empty-state fade-in">
      <div className="empty-state-icon">
        <Icon size={26} />
      </div>
      <h2 className="empty-state-title">{title}</h2>
      <p className="empty-state-desc">{description}</p>
      {showActions && (
        <div className="action-group" style={{ justifyContent: 'center', marginTop: 6 }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigate(actionTo)}
          >
            <FilePlus2 size={16} />
            {actionLabel}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={loadDemoData}
          >
            <Sparkles size={16} />
            Load Demo Data
          </button>
        </div>
      )}
    </div>
  );
}
