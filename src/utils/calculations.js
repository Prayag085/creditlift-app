import { toNumber } from './formatters.js';

/**
 * Pure JavaScript financial calculations for CreditLift (Phase 1).
 * Modular design enables plugging in a Phase 2 backend/ML service
 * without modifying React UI components.
 */

export function normalizeCards(cards) {
  if (!Array.isArray(cards)) return [];
  return cards
    .filter((card) => {
      const limit = toNumber(card?.limit, 0);
      const balance = toNumber(card?.balance, 0);
      const name = String(card?.name || '').trim();
      return name !== '' || limit > 0 || balance > 0;
    })
    .map((card, idx) => {
      const limit = Math.max(0, toNumber(card.limit, 0));
      const balance = Math.max(0, toNumber(card.balance, 0));
      const apr = Math.max(0, toNumber(card.apr, 0));
      const utilization = limit > 0 ? (balance / limit) * 100 : 0;
      const available = Math.max(0, limit - balance);
      return {
        id: card.id || `card-${idx + 1}`,
        name: String(card.name || `Card ${idx + 1}`).trim(),
        limit,
        balance,
        apr,
        utilization,
        available,
      };
    });
}

export function normalizeLoans(loans) {
  if (!Array.isArray(loans)) return [];
  return loans
    .filter((loan) => {
      const outstanding = toNumber(loan?.outstanding, 0);
      const emi = toNumber(loan?.emi, 0);
      const name = String(loan?.name || '').trim();
      return name !== '' || outstanding > 0 || emi > 0;
    })
    .map((loan, idx) => ({
      id: loan.id || `loan-${idx + 1}`,
      name: String(loan.name || `Loan ${idx + 1}`).trim(),
      type: loan.type === 'secured' ? 'secured' : 'unsecured',
      outstanding: Math.max(0, toNumber(loan.outstanding, 0)),
      emi: Math.max(0, toNumber(loan.emi, 0)),
      interestRate: Math.max(0, toNumber(loan.interestRate, 0)),
    }));
}

/**
 * Formula: Credit Utilization = (Total Card Balance / Total Card Limit) * 100
 */
export function calculateCreditUtilization(totalBalance, totalLimit) {
  const balance = Math.max(0, toNumber(totalBalance, 0));
  const limit = Math.max(0, toNumber(totalLimit, 0));
  if (limit <= 0) return 0;
  return (balance / limit) * 100;
}

/**
 * Amount required to repay across cards to bring utilization down to targetPct.
 */
export function calculatePaydownForTarget(totalBalance, totalLimit, targetPct = 30) {
  const balance = Math.max(0, toNumber(totalBalance, 0));
  const limit = Math.max(0, toNumber(totalLimit, 0));
  const target = Math.max(0, Math.min(100, toNumber(targetPct, 30)));
  if (limit <= 0) return 0;
  const maxBalanceAllowed = (limit * target) / 100;
  return Math.max(0, balance - maxBalanceAllowed);
}

/**
 * Debt-to-Income Ratio (DTI) = (Monthly Debt Obligations / Monthly Income) * 100
 * Monthly obligations default to existing EMIs (plus optional minimum card payment estimate if requested).
 */
export function calculateDTI(monthlyDebtPayments, monthlyIncome) {
  const income = Math.max(0, toNumber(monthlyIncome, 0));
  const debt = Math.max(0, toNumber(monthlyDebtPayments, 0));
  if (income <= 0) return 0;
  return (debt / income) * 100;
}

/**
 * Monthly Repayment Budget:
 * Monthly Income - Essential Expenses - Existing EMIs - Planned Savings Contribution
 */
export function calculateMonthlyBudget({
  monthlyIncome,
  essentialExpenses,
  existingEmis,
  monthlySavingsContribution,
}) {
  const income = Math.max(0, toNumber(monthlyIncome, 0));
  const expenses = Math.max(0, toNumber(essentialExpenses, 0));
  const emis = Math.max(0, toNumber(existingEmis, 0));
  const savings = Math.max(0, toNumber(monthlySavingsContribution, 0));
  const remaining = income - expenses - emis - savings;
  return {
    income,
    expenses,
    emis,
    savings,
    remaining,
    isDeficit: remaining < 0,
    discretionaryBeforeSavings: income - expenses - emis,
  };
}

/**
 * Estimate how many months of essential expenses + EMIs current savings can cover.
 */
export function calculateEmergencyMonths(currentSavings, essentialExpenses, existingEmis = 0) {
  const monthlyNeeds = Math.max(0, toNumber(essentialExpenses, 0)) + Math.max(0, toNumber(existingEmis, 0));
  const savings = Math.max(0, toNumber(currentSavings, 0));
  if (monthlyNeeds <= 0) return savings > 0 ? 12 : 0;
  return savings / monthlyNeeds;
}

/**
 * Utilization status metadata (educational guideline bands).
 */
export function getUtilizationBand(utilization) {
  const pct = toNumber(utilization, 0);
  if (pct <= 10) return { label: 'Very Low', tone: 'green', code: 'optimal' };
  if (pct <= 30) return { label: 'Within 30% Guideline', tone: 'teal', code: 'healthy' };
  if (pct <= 50) return { label: 'Elevated', tone: 'amber', code: 'elevated' };
  if (pct <= 75) return { label: 'High', tone: 'amber', code: 'high' };
  return { label: 'Critical', tone: 'red', code: 'critical' };
}

export function getDtiBand(dti) {
  const pct = toNumber(dti, 0);
  if (pct <= 20) return { label: 'Healthy', tone: 'green', code: 'healthy' };
  if (pct <= 36) return { label: 'Manageable', tone: 'teal', code: 'manageable' };
  if (pct <= 50) return { label: 'Stretched', tone: 'amber', code: 'stretched' };
  return { label: 'Heavy Burden', tone: 'red', code: 'heavy' };
}

export function getScoreCategory(score) {
  const val = toNumber(score, 0);
  if (val >= 750) return { label: 'Strong Range', tone: 'green' };
  if (val >= 700) return { label: 'Good Range', tone: 'teal' };
  if (val >= 650) return { label: 'Fair Range', tone: 'amber' };
  if (val >= 300) return { label: 'Needs Recovery', tone: 'red' };
  return { label: 'Not Entered', tone: 'neutral' };
}

/**
 * Allocate a lump-sum card repayment across cards using a chosen strategy:
 * - 'highest_utilization': prioritizes cards with highest utilization %
 * - 'highest_apr': prioritizes cards with highest APR %
 * - 'snowball': prioritizes smallest balance first
 */
export function simulateCardPaydownAllocation(cards, paymentAmount, strategy = 'highest_utilization') {
  const normalized = normalizeCards(cards).map((c) => ({ ...c, paid: 0, newBalance: c.balance }));
  let remaining = Math.max(0, toNumber(paymentAmount, 0));

  const sortedIndices = normalized
    .map((card, idx) => ({ card, idx }))
    .sort((a, b) => {
      if (strategy === 'highest_apr') {
        if (b.card.apr !== a.card.apr) return b.card.apr - a.card.apr;
        return b.card.utilization - a.card.utilization;
      }
      if (strategy === 'snowball') {
        if (a.card.balance !== b.card.balance) return a.card.balance - b.card.balance;
        return b.card.utilization - a.card.utilization;
      }
      // Default: highest utilization first
      if (b.card.utilization !== a.card.utilization) return b.card.utilization - a.card.utilization;
      return b.card.balance - a.card.balance;
    });

  for (const { idx } of sortedIndices) {
    if (remaining <= 0) break;
    const card = normalized[idx];
    const pay = Math.min(card.balance, remaining);
    card.paid = pay;
    card.newBalance = Math.max(0, card.balance - pay);
    card.newUtilization = card.limit > 0 ? (card.newBalance / card.limit) * 100 : 0;
    remaining -= pay;
  }

  return normalized.map((c) => ({
    ...c,
    newUtilization: c.limit > 0 ? (c.newBalance / c.limit) * 100 : 0,
  }));
}

/**
 * Compute all consolidated dashboard & analytics metrics from a profile object.
 */
export function computeFinancialSummary(profile) {
  if (!profile) return null;

  const income = Math.max(0, toNumber(profile.monthlyIncome, 0));
  const expenses = Math.max(0, toNumber(profile.essentialExpenses, 0));
  const enteredEmis = Math.max(0, toNumber(profile.existingEmis, 0));
  const savingsContribution = Math.max(0, toNumber(profile.monthlySavingsContribution, 0));
  const currentSavings = Math.max(0, toNumber(profile.currentSavings, 0));
  const creditScore =
    profile.creditScore !== '' && profile.creditScore !== null && profile.creditScore !== undefined
      ? toNumber(profile.creditScore, null)
      : null;

  const cards = normalizeCards(profile.creditCards);
  const loans = normalizeLoans(profile.loans);

  const totalCardLimit = cards.reduce((sum, c) => sum + c.limit, 0);
  const totalCardBalance = cards.reduce((sum, c) => sum + c.balance, 0);
  const totalAvailableCredit = Math.max(0, totalCardLimit - totalCardBalance);
  const overallUtilization = calculateCreditUtilization(totalCardBalance, totalCardLimit);

  const totalLoanOutstanding = loans.reduce((sum, l) => sum + l.outstanding, 0);
  const sumLoanEmis = loans.reduce((sum, l) => sum + l.emi, 0);
  const totalDebtOutstanding = totalCardBalance + totalLoanOutstanding;

  const securedLoans = loans.filter((l) => l.type === 'secured');
  const unsecuredLoans = loans.filter((l) => l.type === 'unsecured');
  const securedBalance = securedLoans.reduce((sum, l) => sum + l.outstanding, 0);
  const unsecuredBalance = unsecuredLoans.reduce((sum, l) => sum + l.outstanding, 0) + totalCardBalance;

  // Use the entered existing EMI value for affordability (matches user's explicit input);
  // keep sumLoanEmis available to highlight discrepancies if loans list EMIs differ.
  const effectiveMonthlyEmis = enteredEmis > 0 ? enteredEmis : sumLoanEmis;

  // Illustrative minimum card payment obligation estimate (5% of card balance) for awareness
  const estimatedMinCardPayment = totalCardBalance * 0.05;
  const dtiRatio = calculateDTI(effectiveMonthlyEmis, income);
  const totalObligationDti = calculateDTI(effectiveMonthlyEmis + estimatedMinCardPayment, income);

  const budget = calculateMonthlyBudget({
    monthlyIncome: income,
    essentialExpenses: expenses,
    existingEmis: effectiveMonthlyEmis,
    monthlySavingsContribution: savingsContribution,
  });

  const emergencyMonths = calculateEmergencyMonths(currentSavings, expenses, effectiveMonthlyEmis);
  const savingsRate = income > 0 ? (savingsContribution / income) * 100 : 0;

  const paydownTo30 = calculatePaydownForTarget(totalCardBalance, totalCardLimit, 30);
  const paydownTo10 = calculatePaydownForTarget(totalCardBalance, totalCardLimit, 10);

  const hasCards = cards.length > 0 && totalCardLimit > 0;
  const hasLoans = loans.length > 0;
  const activeAccountCount = cards.length + loans.length;
  const accountAgeMonths =
    profile.accountAgeMonths !== '' && profile.accountAgeMonths !== null && profile.accountAgeMonths !== undefined
      ? toNumber(profile.accountAgeMonths, null)
      : null;

  return {
    income,
    expenses,
    enteredEmis,
    sumLoanEmis,
    effectiveMonthlyEmis,
    savingsContribution,
    currentSavings,
    creditScore,
    paymentHistory: profile.paymentHistory || 'excellent',
    recentHardInquiries: Math.max(0, Math.round(toNumber(profile.recentHardInquiries, 0))),
    accountAgeMonths,
    cards,
    loans,
    hasCards,
    hasLoans,
    activeAccountCount,
    totalCardLimit,
    totalCardBalance,
    totalAvailableCredit,
    overallUtilization,
    utilizationBand: getUtilizationBand(overallUtilization),
    totalLoanOutstanding,
    totalDebtOutstanding,
    securedLoans,
    unsecuredLoans,
    securedBalance,
    unsecuredBalance,
    estimatedMinCardPayment,
    dtiRatio,
    totalObligationDti,
    dtiBand: getDtiBand(dtiRatio),
    budget,
    emergencyMonths,
    savingsRate,
    paydownTo30,
    paydownTo10,
    scoreCategory: getScoreCategory(creditScore),
  };
}
