/**
 * Formatting helpers for currency, percentages, numbers, and dates.
 */

export const CURRENCY_CONFIG = {
  INR: { symbol: '₹', locale: 'en-IN', label: 'INR (₹)' },
  USD: { symbol: '$', locale: 'en-US', label: 'USD ($)' },
};

export function toNumber(value, fallback = 0) {
  if (value === '' || value === null || value === undefined) return fallback;
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

export function formatCurrency(value, currency = 'INR', options = {}) {
  const cfg = CURRENCY_CONFIG[currency] || CURRENCY_CONFIG.INR;
  const amount = toNumber(value, 0);
  const abs = Math.abs(amount);
  const formatted = new Intl.NumberFormat(cfg.locale, {
    maximumFractionDigits: options.decimals ?? 0,
    minimumFractionDigits: options.decimals ?? 0,
  }).format(abs);
  return `${amount < 0 ? '-' : ''}${cfg.symbol}${formatted}`;
}

export function formatCompactCurrency(value, currency = 'INR') {
  const cfg = CURRENCY_CONFIG[currency] || CURRENCY_CONFIG.INR;
  const amount = toNumber(value, 0);
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';

  if (currency === 'INR') {
    if (abs >= 10000000) return `${sign}${cfg.symbol}${(abs / 10000000).toFixed(2)}Cr`;
    if (abs >= 100000) return `${sign}${cfg.symbol}${(abs / 100000).toFixed(1)}L`;
    if (abs >= 1000) return `${sign}${cfg.symbol}${(abs / 1000).toFixed(1)}k`;
  } else {
    if (abs >= 1000000) return `${sign}${cfg.symbol}${(abs / 1000000).toFixed(2)}M`;
    if (abs >= 1000) return `${sign}${cfg.symbol}${(abs / 1000).toFixed(1)}k`;
  }
  return `${sign}${cfg.symbol}${Math.round(abs)}`;
}

export function formatPercent(value, decimals = 1) {
  const num = toNumber(value, 0);
  return `${num.toFixed(decimals)}%`;
}

export function formatMonthLabel(monthKey) {
  if (!monthKey || typeof monthKey !== 'string') return '';
  const parts = monthKey.split('-');
  if (parts.length !== 2) return monthKey;
  const year = Number(parts[0]);
  const month = Number(parts[1]) - 1;
  if (!Number.isFinite(year) || !Number.isFinite(month)) return monthKey;
  const date = new Date(year, month, 1);
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

export function getCurrentMonthKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getInitials(name) {
  if (!name || !name.trim()) return 'CL';
  const cleaned = name.replace(/\(demo\)/i, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
