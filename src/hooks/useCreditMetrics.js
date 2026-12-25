import { useMemo } from 'react';
import { useCredit } from '../context/CreditContext.jsx';
import { computeFinancialSummary } from '../utils/calculations.js';
import { assessCreditRisks } from '../utils/riskAssessment.js';
import { generateRepaymentPlans } from '../utils/repaymentOptimizer.js';
import { generateRecoveryPlan } from '../utils/recommendationEngine.js';

export function useCreditMetrics() {
  const { profile, currency, repaymentState } = useCredit();

  const summary = useMemo(() => (profile ? computeFinancialSummary(profile) : null), [profile]);

  const riskReport = useMemo(() => (summary ? assessCreditRisks(summary) : null), [summary]);

  const repaymentPlans = useMemo(
    () => (summary ? generateRepaymentPlans(summary, repaymentState.customAmount) : null),
    [summary, repaymentState.customAmount]
  );

  const recoveryTasks = useMemo(
    () => (summary && riskReport ? generateRecoveryPlan(summary, riskReport, currency) : []),
    [summary, riskReport, currency]
  );

  return {
    summary,
    riskReport,
    repaymentPlans,
    recoveryTasks,
  };
}
