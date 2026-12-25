import { toNumber } from './formatters.js';

/**
 * Validate the Financial Profile form values.
 * Returns { isValid: boolean, errors: Record<string, string>, cardErrors: Record<string, object>, loanErrors: Record<string, object> }
 */
export function validateProfile(profile) {
  const errors = {};
  const cardErrors = {};
  const loanErrors = {};

  const income = toNumber(profile.monthlyIncome, NaN);
  if (profile.monthlyIncome === '' || Number.isNaN(income) || income <= 0) {
    errors.monthlyIncome = 'Enter a valid monthly income greater than 0.';
  }

  const expenses = toNumber(profile.essentialExpenses, NaN);
  if (profile.essentialExpenses === '' || Number.isNaN(expenses) || expenses < 0) {
    errors.essentialExpenses = 'Essential expenses cannot be negative.';
  }

  const emis = toNumber(profile.existingEmis, 0);
  if (profile.existingEmis !== '' && (Number.isNaN(emis) || emis < 0)) {
    errors.existingEmis = 'Existing EMI payments cannot be negative.';
  }

  const savingsContrib = toNumber(profile.monthlySavingsContribution, 0);
  if (
    profile.monthlySavingsContribution !== '' &&
    (Number.isNaN(savingsContrib) || savingsContrib < 0)
  ) {
    errors.monthlySavingsContribution = 'Monthly savings contribution cannot be negative.';
  }

  const currentSavings = toNumber(profile.currentSavings, 0);
  if (profile.currentSavings !== '' && (Number.isNaN(currentSavings) || currentSavings < 0)) {
    errors.currentSavings = 'Current savings cannot be negative.';
  }

  if (profile.creditScore !== '' && profile.creditScore !== null && profile.creditScore !== undefined) {
    const score = toNumber(profile.creditScore, NaN);
    if (Number.isNaN(score) || !Number.isInteger(score) || score < 300 || score > 900) {
      errors.creditScore = 'Credit score must be a whole number between 300 and 900.';
    }
  }

  if (profile.recentHardInquiries !== '' && profile.recentHardInquiries !== undefined) {
    const inquiries = toNumber(profile.recentHardInquiries, NaN);
    if (Number.isNaN(inquiries) || !Number.isInteger(inquiries) || inquiries < 0 || inquiries > 50) {
      errors.recentHardInquiries = 'Enter a whole number between 0 and 50.';
    }
  }

  if (profile.accountAgeMonths !== '' && profile.accountAgeMonths !== null && profile.accountAgeMonths !== undefined) {
    const age = toNumber(profile.accountAgeMonths, NaN);
    if (Number.isNaN(age) || !Number.isInteger(age) || age < 0 || age > 720) {
      errors.accountAgeMonths = 'Enter account age in whole months (0–720).';
    }
  }

  // Validate credit cards (allow optional empty card row if only one untouched? Require valid if filled or multiple)
  const cards = Array.isArray(profile.creditCards) ? profile.creditCards : [];
  cards.forEach((card) => {
    const hasAnyValue =
      String(card.name || '').trim() !== '' ||
      String(card.limit ?? '').trim() !== '' ||
      String(card.balance ?? '').trim() !== '';
    if (!hasAnyValue) return;

    const cErr = {};
    if (!String(card.name || '').trim()) {
      cErr.name = 'Enter a card label (e.g., Rewards Card).';
    }
    const limit = toNumber(card.limit, NaN);
    if (card.limit === '' || Number.isNaN(limit) || limit <= 0) {
      cErr.limit = 'Credit limit must be greater than 0.';
    }
    const balance = toNumber(card.balance, NaN);
    if (card.balance === '' || Number.isNaN(balance) || balance < 0) {
      cErr.balance = 'Outstanding balance cannot be negative.';
    }
    if (card.apr !== '' && card.apr !== undefined && card.apr !== null) {
      const apr = toNumber(card.apr, NaN);
      if (Number.isNaN(apr) || apr < 0 || apr > 100) {
        cErr.apr = 'APR should be between 0% and 100%.';
      }
    }
    if (Object.keys(cErr).length > 0) {
      cardErrors[card.id] = cErr;
    }
  });

  // Validate loans
  const loans = Array.isArray(profile.loans) ? profile.loans : [];
  loans.forEach((loan) => {
    const lErr = {};
    if (!String(loan.name || '').trim()) {
      lErr.name = 'Enter a loan label.';
    }
    const outstanding = toNumber(loan.outstanding, NaN);
    if (loan.outstanding === '' || Number.isNaN(outstanding) || outstanding < 0) {
      lErr.outstanding = 'Outstanding loan balance cannot be negative.';
    }
    const emi = toNumber(loan.emi, 0);
    if (loan.emi !== '' && (Number.isNaN(emi) || emi < 0)) {
      lErr.emi = 'EMI cannot be negative.';
    }
    if (loan.interestRate !== '' && loan.interestRate !== undefined && loan.interestRate !== null) {
      const rate = toNumber(loan.interestRate, NaN);
      if (Number.isNaN(rate) || rate < 0 || rate > 60) {
        lErr.interestRate = 'Interest rate should be between 0% and 60%.';
      }
    }
    if (Object.keys(lErr).length > 0) {
      loanErrors[loan.id] = lErr;
    }
  });

  const isValid =
    Object.keys(errors).length === 0 &&
    Object.keys(cardErrors).length === 0 &&
    Object.keys(loanErrors).length === 0;

  return { isValid, errors, cardErrors, loanErrors };
}
