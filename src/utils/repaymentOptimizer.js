import { calculateCreditUtilization } from './calculations.js';

/**
 * Smart Repayment Optimizer
 * Builds Conservative, Balanced, Aggressive, and Custom plans based on:
 *   Remaining Budget = Monthly Income − Essential Expenses − Existing EMIs − Planned Savings
 * Never recommends spending 100% of remaining cash, and explicitly flags unaffordable plans.
 */

function evaluatePlan({
  id,
  name,
  subtitle,
  allocationPct,
  additionalRepayment,
  summary,
  isCustom = false,
}) {
  const remainingBudget = summary.budget.remaining;
  const income = summary.income;
  const extra = Math.max(0, Math.round(additionalRepayment));

  // Target extra debt to clear: prioritize credit cards first, then loans
  const cardBalance = summary.totalCardBalance;
  const totalDebt = summary.totalDebtOutstanding;

  const totalMonthlyDebtPayments = summary.effectiveMonthlyEmis + extra;
  const remainingMonthlyCash = remainingBudget - extra;

  // Affordability assessment
  const minSafetyBuffer = Math.max(2000, Math.round(income * 0.05));
  let affordabilityStatus = 'Affordable';
  let affordabilityTone = 'green';
  let safetyWarning = null;

  if (remainingBudget <= 0) {
    affordabilityStatus = extra === 0 ? 'Cash Deficit' : 'Unaffordable';
    affordabilityTone = 'red';
    safetyWarning =
      'Your current monthly income does not cover essential expenses, existing EMIs, and planned savings. Additional repayments are unaffordable until cash flow is positive.';
  } else if (extra > remainingBudget) {
    affordabilityStatus = 'Unaffordable';
    affordabilityTone = 'red';
    safetyWarning = `This plan exceeds your estimated remaining monthly budget by ${Math.round(extra - remainingBudget).toLocaleString()}. Reducing this amount protects you from missing essential bills or taking new debt.`;
  } else if (remainingMonthlyCash < minSafetyBuffer) {
    affordabilityStatus = 'Tight Cushion';
    affordabilityTone = 'amber';
    safetyWarning =
      'This repayment leaves very little unallocated cash buffer for unexpected monthly expenses. Consider keeping at least 5%–10% of income free as a safety margin.';
  } else if (extra > remainingBudget * 0.8) {
    affordabilityStatus = 'Aggressive Buffer';
    affordabilityTone = 'amber';
    safetyWarning =
      'Over 80% of your remaining monthly cash is committed to extra repayment. Ensure variable costs will not push you back onto credit cards.';
  }

  // Monthly & 6-month projections (assuming extra payments go to credit cards first)
  const cardPay1Mo = Math.min(cardBalance, extra);
  const newCardBalance1Mo = Math.max(0, cardBalance - cardPay1Mo);
  const utilizationAfter1Mo = calculateCreditUtilization(newCardBalance1Mo, summary.totalCardLimit);

  const extra6Mo = extra * 6;
  const cardPay6Mo = Math.min(cardBalance, extra6Mo);
  const newCardBalance6Mo = Math.max(0, cardBalance - cardPay6Mo);
  const utilizationAfter6Mo = calculateCreditUtilization(newCardBalance6Mo, summary.totalCardLimit);

  const estimatedDebtReduction1Mo = Math.min(totalDebt, extra);
  const estimatedDebtReduction6Mo = Math.min(totalDebt, extra6Mo);

  // Months to clear credit card balance (simple principal estimate; excludes new interest/spends)
  const monthsToClearCards =
    cardBalance <= 0 ? 0 : extra > 0 ? Math.ceil(cardBalance / extra) : null;

  // Savings impact note
  let savingsImpact = 'Planned monthly savings preserved completely.';
  if (remainingMonthlyCash < 0) {
    savingsImpact = `Would draw down savings by ~${Math.round(Math.abs(remainingMonthlyCash)).toLocaleString()}/month.`;
  } else if (remainingMonthlyCash < minSafetyBuffer) {
    savingsImpact = 'Preserves planned savings, but leaves minimal buffer for surprise costs.';
  } else if (allocationPct >= 0.7) {
    savingsImpact = 'Planned savings kept intact; less surplus left for spontaneous savings boosts.';
  }

  return {
    id,
    name,
    subtitle,
    allocationPct,
    isCustom,
    additionalRepayment: extra,
    totalMonthlyDebtPayments,
    remainingMonthlyCash,
    estimatedDebtReduction1Mo,
    estimatedDebtReduction6Mo,
    newCardBalance1Mo,
    newCardBalance6Mo,
    utilizationAfter1Mo,
    utilizationAfter6Mo,
    monthsToClearCards,
    savingsImpact,
    affordabilityStatus,
    affordabilityTone,
    isAffordable: remainingMonthlyCash >= 0 && extra <= Math.max(0, remainingBudget),
    safetyWarning,
    minSafetyBuffer,
  };
}

export function generateRepaymentPlans(summary, customAmount = null) {
  if (!summary) return null;

  const available = Math.max(0, summary.budget.remaining);

  // Cap suggested repayment cleanly below 100% of remaining budget (never recommend spending all cash)
  const conservativeAmount = Math.round(available * 0.25);
  const balancedAmount = Math.round(available * 0.5);
  const aggressiveAmount = Math.round(available * 0.75);

  const plans = [
    evaluatePlan({
      id: 'conservative',
      name: 'Conservative Plan',
      subtitle: 'Prioritizes maximum cash cushion (~25% of remaining budget)',
      allocationPct: 0.25,
      additionalRepayment: conservativeAmount,
      summary,
    }),
    evaluatePlan({
      id: 'balanced',
      name: 'Balanced Plan',
      subtitle: 'Steady debt recovery with healthy margin (~50% of remaining budget)',
      allocationPct: 0.5,
      additionalRepayment: balancedAmount,
      summary,
    }),
    evaluatePlan({
      id: 'aggressive',
      name: 'Aggressive Plan',
      subtitle: 'Faster payoff while retaining 25% buffer (~75% of remaining budget)',
      allocationPct: 0.75,
      additionalRepayment: aggressiveAmount,
      summary,
    }),
  ];

  const effectiveCustom =
    customAmount !== null && customAmount !== undefined && customAmount !== ''
      ? Math.max(0, Number(customAmount) || 0)
      : balancedAmount;

  const customPlan = evaluatePlan({
    id: 'custom',
    name: 'Custom Plan',
    subtitle: 'Adjusted manually using your slider or input',
    allocationPct: available > 0 ? effectiveCustom / available : 0,
    additionalRepayment: effectiveCustom,
    summary,
    isCustom: true,
  });

  // Safety-capped suggested maximum (80% of remaining budget)
  const suggestedMaxSafe = Math.round(available * 0.8);

  return {
    availableBudget: summary.budget.remaining,
    suggestedRecommended: balancedAmount,
    suggestedMaxSafe,
    plans,
    customPlan,
  };
}
