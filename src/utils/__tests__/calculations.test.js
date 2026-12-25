import test from 'node:test';
import assert from 'node:assert/strict';

import {
  calculateCreditUtilization,
  calculateDTI,
  calculateMonthlyBudget,
  calculatePaydownForTarget,
  computeFinancialSummary,
  simulateCardPaydownAllocation,
} from '../calculations.js';
import { assessCreditRisks } from '../riskAssessment.js';
import { generateRepaymentPlans } from '../repaymentOptimizer.js';
import { runWhatIfSimulation } from '../simulation.js';
import { generateRecoveryPlan } from '../recommendationEngine.js';
import { evaluateLoanReadiness } from '../loanReadiness.js';
import { validateProfile } from '../validation.js';
import { createDemoProfile } from '../../data/demoData.js';

test('Credit utilization calculation handles normal and zero-limit cases', () => {
  assert.equal(calculateCreditUtilization(60000, 200000), 30);
  assert.equal(calculateCreditUtilization(148500, 250000), 59.4);
  assert.equal(calculateCreditUtilization(0, 100000), 0);
  assert.equal(calculateCreditUtilization(5000, 0), 0);
});

test('Target paydown calculation returns exact reduction needed', () => {
  assert.equal(calculatePaydownForTarget(148500, 250000, 30), 73500);
  assert.equal(calculatePaydownForTarget(50000, 200000, 30), 0);
  assert.equal(calculatePaydownForTarget(100000, 200000, 10), 80000);
});

test('Debt-to-income ratio calculation', () => {
  assert.equal(calculateDTI(17000, 85000), 20);
  assert.equal(calculateDTI(0, 50000), 0);
  assert.equal(calculateDTI(10000, 0), 0);
});

test('Monthly budget formula subtracts expenses, EMIs, and savings', () => {
  const budget = calculateMonthlyBudget({
    monthlyIncome: 85000,
    essentialExpenses: 32000,
    existingEmis: 16500,
    monthlySavingsContribution: 8000,
  });
  assert.equal(budget.remaining, 28500);
  assert.equal(budget.isDeficit, false);

  const deficit = calculateMonthlyBudget({
    monthlyIncome: 30000,
    essentialExpenses: 22000,
    existingEmis: 10000,
    monthlySavingsContribution: 5000,
  });
  assert.equal(deficit.remaining, -7000);
  assert.equal(deficit.isDeficit, true);
});

test('Card paydown allocation targets highest utilization first', () => {
  const cards = [
    { id: 'c1', name: 'Low Util', limit: 100000, balance: 20000, apr: 30 },
    { id: 'c2', name: 'High Util', limit: 100000, balance: 80000, apr: 38 },
  ];
  const allocated = simulateCardPaydownAllocation(cards, 30000, 'highest_utilization');
  const high = allocated.find((c) => c.id === 'c2');
  const low = allocated.find((c) => c.id === 'c1');
  assert.equal(high.paid, 30000);
  assert.equal(high.newBalance, 50000);
  assert.equal(low.paid, 0);
});

test('Demo profile computes consistent summary, risk findings, and plans', () => {
  const demo = createDemoProfile();
  const summary = computeFinancialSummary(demo);

  assert.equal(summary.totalCardLimit, 250000);
  assert.equal(summary.totalCardBalance, 148500);
  assert.equal(Math.round(summary.overallUtilization * 10) / 10, 59.4);
  assert.equal(summary.totalLoanOutstanding, 302000);
  assert.equal(summary.budget.remaining, 28500);

  const riskReport = assessCreditRisks(summary);
  assert.ok(riskReport.findings.length >= 6);
  assert.equal(riskReport.counts.high >= 2, true);

  const repayment = generateRepaymentPlans(summary, 35000);
  assert.equal(repayment.plans.length, 3);
  assert.equal(repayment.plans[0].additionalRepayment < repayment.availableBudget, true);
  assert.equal(repayment.plans[2].additionalRepayment < repayment.availableBudget, true);
  assert.equal(repayment.customPlan.isAffordable, false);
  assert.ok(repayment.customPlan.safetyWarning);
});

test('What-If simulation reduces utilization when card repayment increases', () => {
  const summary = computeFinancialSummary(createDemoProfile());
  const sim = runWhatIfSimulation(summary, {
    cardRepayment: 20000,
    loanRepayment: 0,
    monthlySavingsContribution: 8000,
    monthlyExpenses: 32000,
  });
  assert.ok(sim.simulated.utilization < sim.current.utilization);
  assert.equal(sim.simulated.totalCardBalance, 128500);
  assert.equal(sim.simulated.remainingCash, 8500);
});

test('Personalized recovery plan adapts to profile concerns', () => {
  const demoSummary = computeFinancialSummary(createDemoProfile());
  const demoRisks = assessCreditRisks(demoSummary);
  const demoTasks = generateRecoveryPlan(demoSummary, demoRisks, 'INR');

  const healthyProfile = {
    monthlyIncome: 100000,
    essentialExpenses: 30000,
    existingEmis: 5000,
    monthlySavingsContribution: 25000,
    currentSavings: 400000,
    creditScore: 790,
    paymentHistory: 'excellent',
    recentHardInquiries: 0,
    creditCards: [{ id: '1', name: 'Main Card', limit: 200000, balance: 15000, apr: 30 }],
    loans: [],
  };
  const healthySummary = computeFinancialSummary(healthyProfile);
  const healthyRisks = assessCreditRisks(healthySummary);
  const healthyTasks = generateRecoveryPlan(healthySummary, healthyRisks, 'INR');

  assert.ok(demoTasks.some((t) => t.id === 'task_reduce_utilization'));
  assert.ok(demoTasks.some((t) => t.id === 'task_autopay_recovery'));
  assert.ok(!healthyTasks.some((t) => t.id === 'task_reduce_utilization'));
  assert.ok(!healthyTasks.some((t) => t.id === 'task_autopay_recovery'));
});

test('Loan readiness checker flags prospective unaffordable EMI', () => {
  const summary = computeFinancialSummary(createDemoProfile());
  const result = evaluateLoanReadiness(summary, 30000, 'INR');
  assert.equal(result.overallStatus, 'Consider Waiting');
  assert.equal(result.overallTone, 'red');
  assert.ok(result.concerns.length > 0);
});

test('Profile validation rejects negative values and out-of-range credit score', () => {
  const bad = validateProfile({
    monthlyIncome: -5000,
    essentialExpenses: -100,
    existingEmis: 0,
    monthlySavingsContribution: 0,
    currentSavings: 0,
    creditScore: 950,
    recentHardInquiries: -1,
    creditCards: [{ id: 'c1', name: 'Bad Card', limit: 0, balance: -10 }],
    loans: [],
  });
  assert.equal(bad.isValid, false);
  assert.ok(bad.errors.monthlyIncome);
  assert.ok(bad.errors.essentialExpenses);
  assert.ok(bad.errors.creditScore);
  assert.ok(bad.errors.recentHardInquiries);
  assert.ok(bad.cardErrors.c1.limit);
  assert.ok(bad.cardErrors.c1.balance);
});
