import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle, X } from 'lucide-react';
import { useCredit } from '../../context/CreditContext.jsx';

export default function ToastContainer() {
  const { toasts, dismissToast } = useCredit();

  if (toasts.length === 0) return null;

  return (
    <div className="toast-container" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast ${toast.tone}`}>
          {toast.tone === 'success' && <CheckCircle2 size={17} style={{ color: '#2dd4bf', flexShrink: 0 }} />}
          {toast.tone === 'warning' && <AlertTriangle size={17} style={{ color: '#fbbf24', flexShrink: 0 }} />}
          {toast.tone === 'danger' && <XCircle size={17} style={{ color: '#f87171', flexShrink: 0 }} />}
          <span style={{ flex: 1 }}>{toast.message}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            style={{
              background: 'none',
              border: 'none',
              color: 'rgba(255,255,255,0.65)',
              padding: 2,
              display: 'flex',
            }}
            aria-label="Dismiss notification"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
