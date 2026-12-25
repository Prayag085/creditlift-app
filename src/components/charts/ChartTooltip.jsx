import React from 'react';
import { formatCurrency, formatPercent } from '../../utils/formatters.js';

export default function ChartTooltip({ active, payload, label, currency = 'INR', valueType = 'currency' }) {
  if (!active || !payload || payload.length === 0) return null;

  const formatVal = (val, entry) => {
    if (entry?.unit === '%' || valueType === 'percent') return formatPercent(val);
    if (valueType === 'number') return Number(val).toLocaleString();
    return formatCurrency(val, currency);
  };

  return (
    <div className="chart-tooltip">
      {label && <div className="chart-tooltip-label">{label}</div>}
      {payload.map((entry, idx) => (
        <div key={idx} className="chart-tooltip-row">
          <span style={{ display: 'flex', alignItems: 'center' }}>
            <span
              className="chart-tooltip-dot"
              style={{ background: entry.color || entry.payload?.fill || '#38bdf8' }}
            />
            <span style={{ color: 'rgba(255,255,255,0.8)' }}>{entry.name}</span>
          </span>
          <strong className="tabular-nums">{formatVal(entry.value, entry)}</strong>
        </div>
      ))}
    </div>
  );
}
