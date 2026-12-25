import React from 'react';
import { ShieldCheck, Info } from 'lucide-react';

export default function PrivacyBanner({ variant = 'privacy', children }) {
  const isDisclaimer = variant === 'disclaimer';
  return (
    <div className={`alert ${isDisclaimer ? 'neutral' : 'info'}`} style={{ padding: '10px 14px' }}>
      <span className="alert-icon">
        {isDisclaimer ? <Info size={16} /> : <ShieldCheck size={16} />}
      </span>
      <div className="alert-content" style={{ fontSize: 12.2 }}>
        {children || (
          <>
            <strong>Local Privacy Notice:</strong> CreditLift processes demo or manually
            entered data entirely in your browser using LocalStorage. It does not connect to credit
            bureaus, transmit data to any server, or store real identity numbers.
          </>
        )}
      </div>
    </div>
  );
}
