import {
  calculateCreditUtilization,
  calculateDTI,
  calculateEmergencyMonths,
  calculateMonthlyBudget,
  getDtiBand,
  getUtilizationBand,
} from './calculations.js';
import { assessCreditRisks } from './riskAssessment.js';

/**
 * Interactive What-If Financial Simulator.
 * Compares the Current baseline against user-modified repayment, savings,
 * expenses, and extra loan repayment values.
 */

export function runWhatIfSimulation(summary, inputs) {
  if (!summary) return null;

  const cardRepayment = Math.max(0, Number(inputs.cardRepayment) || 0);
  const loanRepayment = Math.max(0, Number(inputs.loanRepayment) || 0);
  const monthlySavingsContribution = Math.max(
    0,
    inputs.monthlySavingsContribution !== undefined
      ? Number(inputs.monthlySavingsContribution) || 0
      : summary.savingsContribution
  );
  const monthlyExpenses = Math.max(
    0,
    inputs.monthlyExpenses !== undefined
      ? Number(inputs.monthlyExpenses) || 0
      : summary.expenses
  );

  // Current baseline snapshot
  const currentBudget = summary.budget;
  const currentRisks = assessCreditRisks(summary);
  const currentState = {
    monthlyExpenses: summary.expenses,
    monthlySavings: summary.savingsContribution,
    cardRepayment: 0,
    loanRepayment: 0,
    totalCardBalance: summary.totalCardBalance,
    totalLoanBalance: summary.totalLoanOutstanding,
    totalDebt: summary.totalDebtOutstanding,
    utilization: summary.overallUtilization,
    utilizationBand: summary.utilizationBand,
    remainingCash: currentBudget.remaining,
    savingsAfter1Mo: summary.currentSavings + summary.savingsContribution,
    savingsAfter6Mo: summary.currentSavings + summary.savingsContribution * 6,
    dti: summary.dtiRatio,
    dtiBand: summary.dtiBand,
    emergencyMonths: summary.emergencyMonths,
    riskCounts: currentRisks.counts,
    overallRiskLevel: currentRisks.overallLevel,
    healthIndex: currentRisks.healthIndex,
  };

  // Simulated scenario (1-month immediate repayment impact + 6-month projection indicator)
  const effectiveCardPaid = Math.min(summary.totalCardBalance, cardRepayment);
  const effectiveLoanPaid = Math.min(summary.totalLoanOutstanding, loanRepayment);
  const newCardBalance = Math.max(0, summary.totalCardBalance - effectiveCardPaid);
  const newLoanBalance = Math.max(0, summary.totalLoanOutstanding - effectiveLoanPaid);
  const newTotalDebt = newCardBalance + newLoanBalance;
  const newUtilization = calculateCreditUtilization(newCardBalance, summary.totalCardLimit);

  const simBudget = calculateMonthlyBudget({
    monthlyIncome: summary.income,
    essentialExpenses: monthlyExpenses,
    existingEmis: summary.effectiveMonthlyEmis,
    monthlySavingsContribution,
  });

  const remainingCashAfterExtra = simBudget.remaining - effectiveCardPaid - effectiveLoanPaid;
  const shortfall = remainingCashAfterExtra < 0 ? Math.abs(remainingCashAfterExtra) : 0;

  // Savings balance reflects contribution minus any cash shortfall forced from savings
  const savingsAfter1Mo = Math.max(0, summary.currentSavings + monthlySavingsContribution - shortfall);
  const netMonthlySavingsDelta = monthlySavingsContribution - shortfall;
  const savingsAfter6Mo = Math.max(0, summary.currentSavings + netMonthlySavingsDelta * 6);
  const newEmergencyMonths = calculateEmergencyMonths(
    savingsAfter1Mo,
    monthlyExpenses,
    summary.effectiveMonthlyEmis
  );
  const newDti = calculateDTI(summary.effectiveMonthlyEmis, summary.income);

  // Build simulated summary object to run identical risk rules
  const simSummary = {
    ...summary,
    expenses: monthlyExpenses,
    savingsContribution: monthlySavingsContribution,
    currentSavings: savingsAfter1Mo,
    totalCardBalance: newCardBalance,
    totalLoanOutstanding: newLoanBalance,
    totalDebtOutstanding: newTotalDebt,
    overallUtilization: newUtilization,
    utilizationBand: getUtilizationBand(newUtilization),
    dtiRatio: newDti,
    dtiBand: getDtiBand(newDti),
    budget: {
      ...simBudget,
      remaining: remainingCashAfterExtra,
      isDeficit: remainingCashAfterExtra < 0,
    },
    emergencyMonths: newEmergencyMonths,
  };

  const simRisks = assessCreditRisks(simSummary);

  const simulatedState = {
    monthlyExpenses,
    monthlySavings: monthlySavingsContribution,
    cardRepayment: effectiveCardPaid,
    loanRepayment: effectiveLoanPaid,
    totalCardBalance: newCardBalance,
    totalLoanBalance: newLoanBalance,
    totalDebt: newTotalDebt,
    utilization: newUtilization,
    utilizationBand: simSummary.utilizationBand,
    remainingCash: remainingCashAfterExtra,
    savingsAfter1Mo,
    savingsAfter6Mo,
    dti: newDti,
    dtiBand: simSummary.dtiBand,
    emergencyMonths: newEmergencyMonths,
    riskCounts: simRisks.counts,
    overallRiskLevel: simRisks.overallLevel,
    healthIndex: simRisks.healthIndex,
    isUnaffordable: remainingCashAfterExtra < 0,
  };

  return {
    current: currentState,
    simulated: simulatedState,
    deltas: {
      utilization: simulatedState.utilization - currentState.utilization,
      totalDebt: simulatedState.totalDebt - currentState.totalDebt,
      remainingCash: simulatedState.remainingCash - currentState.remainingCash,
      savingsAfter1Mo: simulatedState.savingsAfter1Mo - currentState.savingsAfter1Mo,
      healthIndex: simulatedState.healthIndex - currentState.healthIndex,
    },
  };
}
