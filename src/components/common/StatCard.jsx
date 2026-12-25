import React from 'react';
import Badge from './Badge.jsx';

export default function StatCard({
  label,
  value,
  subtext,
  icon: Icon,
  iconTone = 'navy',
  badgeText,
  badgeTone = 'neutral',
}) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <div>
          <div className="stat-label">{label}</div>
          <div className="stat-value" style={{ marginTop: 6 }}>
            {value}
          </div>
        </div>
        {Icon && (
          <div className={`stat-icon ${iconTone}`}>
            <Icon size={18} />
          </div>
        )}
      </div>
      {(subtext || badgeText) && (
        <div className="stat-meta">
          <span>{subtext}</span>
          {badgeText && <Badge tone={badgeTone}>{badgeText}</Badge>}
        </div>
      )}
    </div>
  );
}
