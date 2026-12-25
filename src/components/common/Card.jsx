import React from 'react';

export default function Card({
  title,
  subtitle,
  icon: Icon,
  headerAction,
  footer,
  children,
  className = '',
  compact = false,
  hover = false,
}) {
  const hasHeader = Boolean(title || subtitle || headerAction);

  return (
    <section className={`card ${hover ? 'card-hover' : ''} ${className}`.trim()}>
      {hasHeader && (
        <header className="card-header">
          <div>
            {title && (
              <h3 className="card-title">
                {Icon && <Icon size={17} style={{ color: 'var(--color-navy-800)' }} />}
                {title}
              </h3>
            )}
            {subtitle && <p className="card-subtitle">{subtitle}</p>}
          </div>
          {headerAction && <div>{headerAction}</div>}
        </header>
      )}
      <div className={`card-body ${compact ? 'compact' : ''}`}>{children}</div>
      {footer && <footer className="card-footer">{footer}</footer>}
    </section>
  );
}
