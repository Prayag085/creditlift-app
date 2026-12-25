import React from 'react';

export default function ProgressBar({
  value = 0,
  max = 100,
  tone = 'blue',
  size = '',
  benchmark = null,
  benchmarkTitle = '',
}) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  const benchPct =
    benchmark !== null && max > 0 ? Math.max(0, Math.min(100, (benchmark / max) * 100)) : null;

  return (
    <div className={`progress-track ${size}`.trim()}>
      <div className={`progress-fill ${tone}`} style={{ width: `${pct}%` }} />
      {benchPct !== null && (
        <span
          className="progress-benchmark"
          style={{ left: `${benchPct}%` }}
          title={benchmarkTitle || `${benchmark}% guideline`}
        />
      )}
    </div>
  );
}
