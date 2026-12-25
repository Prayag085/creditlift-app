import { calculateDTI } from './calculations.js';
import { formatCurrency, formatPercent } from './formatters.js';

/**
 * Educational Loan Readiness Checker.
 * Evaluates general financial preparedness indicators BEFORE applying for a loan.
 * Does NOT guarantee loan approval or predict any bank's underwriting decision.
 */

export function evaluateLoanReadiness(summary, prospectiveEmi = 0, currency = 'INR') {
  if (!summary) return null;

  const extraEmi = Math.max(0, Number(prospectiveEmi) || 0);
  const projectedTotalEmis = summary.effectiveMonthlyEmis + extraEmi;
  const projectedDti = calculateDTI(projectedTotalEmis, summary.income);
  const projectedRemainingCash =
    summary.income - summary.expenses - projectedTotalEmis - summary.savingsContribution;

  const factors = [];
  const concerns = [];
  const prepSteps = [];

  // 1. Income stability / level indicator
  if (summary.income > 0) {
    factors.push({
      id: 'income',
      label: 'Monthly Income Base',
      value: formatCurrency(summary.income, currency),
      status: summary.income >= 25000 ? 'Strong' : 'Needs Attention',
      tone: summary.income >= 25000 ? 'green' : 'amber',
      note: 'Lenders assess income stability, employment tenure, and verifiable bank credits alongside amount.',
    });
  }

  // 2. Existing / Projected DTI
  if (projectedDti <= 36) {
    factors.push({
      id: 'dti',
      label: extraEmi > 0 ? 'Projected Debt-to-Income' : 'Current Debt-to-Income',
      value: formatPercent(projectedDti),
      status: 'Strong',
      tone: 'green',
      note: 'Fixed EMI commitments stay within a commonly comfortable 36% guideline.',
    });
  } else if (projectedDti <= 45) {
    factors.push({
      id: 'dti',
      label: extraEmi > 0 ? 'Projected Debt-to-Income' : 'Current Debt-to-Income',
      value: formatPercent(projectedDti),
      status: 'Needs Attention',
      tone: 'amber',
      note: 'Fixed obligations are getting stretched; lenders may approve smaller amounts or higher rates.',
    });
    concerns.push(`Debt-to-income ratio of ${formatPercent(projectedDti)} exceeds the 36% comfort zone.`);
    prepSteps.push('Pay down an existing short-term loan or consider a lower loan amount/longer comfortable tenure.');
  } else {
    factors.push({
      id: 'dti',
      label: extraEmi > 0 ? 'Projected Debt-to-Income' : 'Current Debt-to-Income',
      value: formatPercent(projectedDti),
      status: 'Caution',
      tone: 'red',
      note: 'High fixed EMI obligations significantly reduce monthly flexibility.',
    });
    concerns.push(`Projected DTI (${formatPercent(projectedDti)}) signals heavy monthly debt strain.`);
    prepSteps.push('Delay new borrowing until existing EMIs drop meaningfully below 40% of income.');
  }

  // 3. Credit Utilization
  if (summary.hasCards) {
    const util = summary.overallUtilization;
    if (util <= 30) {
      factors.push({
        id: 'utilization',
        label: 'Credit Card Utilization',
        value: formatPercent(util),
        status: 'Strong',
        tone: 'green',
        note: 'Low revolving utilization reflects strong credit-line headroom.',
      });
    } else if (util <= 50) {
      factors.push({
        id: 'utilization',
        label: 'Credit Card Utilization',
        value: formatPercent(util),
        status: 'Needs Attention',
        tone: 'amber',
        note: 'Moderate utilization above 30% leaves room for improvement prior to applying.',
      });
      concerns.push(`Credit utilization (${formatPercent(util)}) sits above the 30% guideline.`);
      prepSteps.push(
        `Repay roughly ${formatCurrency(summary.paydownTo30, currency)} toward cards before submitting a new loan application.`
      );
    } else {
      factors.push({
        id: 'utilization',
        label: 'Credit Card Utilization',
        value: formatPercent(util),
        status: 'Caution',
        tone: 'red',
        note: 'High revolving balances often weaken underwriting impressions.',
      });
      concerns.push(`High credit utilization (${formatPercent(util)}) increases perceived borrowing risk.`);
      prepSteps.push('Prioritize reducing card balances under 30%–40% for 1–2 billing cycles before applying.');
    }
  }

  // 4. Payment History
  if (summary.paymentHistory === 'excellent') {
    factors.push({
      id: 'payment_history',
      label: 'Payment History',
      value: 'All On-Time',
      status: 'Strong',
      tone: 'green',
      note: 'No missed payments reported—a key positive indicator.',
    });
  } else if (summary.paymentHistory === 'minor_delay') {
    factors.push({
      id: 'payment_history',
      label: 'Payment History',
      value: 'Occasional Delay',
      status: 'Needs Attention',
      tone: 'amber',
      note: 'A short history of delayed payments warrants tightening due-date discipline.',
    });
    concerns.push('Recent minor payment delay noted.');
    prepSteps.push('Maintain several consecutive on-time cycles with auto-debit before applying.');
  } else {
    factors.push({
      id: 'payment_history',
      label: 'Payment History',
      value: summary.paymentHistory === 'missed_3_plus' ? '3+ Missed' : '1–2 Missed',
      status: 'Caution',
      tone: 'red',
      note: 'Past missed payments are commonly flagged during lender reviews.',
    });
    concerns.push('Recorded missed payments can significantly slow or limit borrowing options.');
    prepSteps.push('Build 6+ months of flawless on-time repayments and inspect your credit report for errors.');
  }

  // 5. Financial Affordability (post-EMI cash flow)
  if (projectedRemainingCash >= summary.income * 0.1) {
    factors.push({
      id: 'affordability',
      label: 'Post-EMI Remaining Cash',
      value: formatCurrency(projectedRemainingCash, currency),
      status: 'Strong',
      tone: 'green',
      note: 'You retain at least 10% of income free after essentials, EMIs, and savings.',
    });
  } else if (projectedRemainingCash >= 0) {
    factors.push({
      id: 'affordability',
      label: 'Post-EMI Remaining Cash',
      value: formatCurrency(projectedRemainingCash, currency),
      status: 'Needs Attention',
      tone: 'amber',
      note: 'Cash flow remains positive, but leaves thin margin for emergencies.',
    });
    concerns.push('Limited surplus cash remains after essentials, EMIs, and planned savings.');
    prepSteps.push('Build a larger cash cushion before taking on an extra fixed monthly obligation.');
  } else {
    factors.push({
      id: 'affordability',
      label: 'Post-EMI Remaining Cash',
      value: formatCurrency(projectedRemainingCash, currency),
      status: 'Caution',
      tone: 'red',
      note: 'Cash flow turns negative under these monthly obligations.',
    });
    concerns.push('Adding or carrying these EMIs creates a monthly budget deficit.');
    prepSteps.push('Reduce prospective loan amount, lower monthly expenses, or postpone applying.');
  }

  // 6. Recent Hard Inquiries
  if (summary.recentHardInquiries <= 2) {
    factors.push({
      id: 'inquiries',
      label: 'Recent Hard Inquiries',
      value: `${summary.recentHardInquiries}`,
      status: 'Strong',
      tone: 'green',
      note: 'Low recent inquiry count avoids signaling urgent credit seeking.',
    });
  } else if (summary.recentHardInquiries <= 4) {
    factors.push({
      id: 'inquiries',
      label: 'Recent Hard Inquiries',
      value: `${summary.recentHardInquiries}`,
      status: 'Needs Attention',
      tone: 'amber',
      note: 'Multiple recent inquiries suggest waiting before adding another application.',
    });
    concerns.push(`${summary.recentHardInquiries} recent hard inquiries recorded.`);
    prepSteps.push('Wait 3–6 months with zero new credit applications before submitting a major loan request.');
  } else {
    factors.push({
      id: 'inquiries',
      label: 'Recent Hard Inquiries',
      value: `${summary.recentHardInquiries}`,
      status: 'Caution',
      tone: 'red',
      note: 'Frequent inquiries can trigger stricter scrutiny from lenders.',
    });
    concerns.push(`High count of recent hard inquiries (${summary.recentHardInquiries}).`);
    prepSteps.push('Pause all new credit applications and check your report for unauthorized inquiries.');
  }

  if (prepSteps.length === 0) {
    prepSteps.push(
      'Review your official credit report to confirm all balances and personal details are accurate.',
      'Compare total borrowing cost (interest rate, processing fees, prepayment rules) across lenders.',
      'Keep emergency savings of at least 3–6 months of expenses untouched when borrowing.'
    );
  }

  const cautionCount = factors.filter((f) => f.status === 'Caution').length;
  const attentionCount = factors.filter((f) => f.status === 'Needs Attention').length;

  let overallStatus = 'Strong Readiness';
  let overallTone = 'green';
  let overallSummary =
    'Your entered financial indicators look well-aligned for exploring borrowing carefully. Remember that actual lender decisions depend on many additional underwriting checks.';

  if (cautionCount > 0) {
    overallStatus = 'Consider Waiting';
    overallTone = 'red';
    overallSummary =
      'One or more key indicators show caution signs. Improving these areas before applying can help protect your budget and borrowing posture.';
  } else if (attentionCount >= 2 || (attentionCount === 1 && projectedRemainingCash < summary.income * 0.08)) {
    overallStatus = 'Needs Preparation';
    overallTone = 'amber';
    overallSummary =
      'Several indicators would benefit from strengthening before submitting a new loan application.';
  }

  return {
    overallStatus,
    overallTone,
    overallSummary,
    projectedTotalEmis,
    projectedDti,
    projectedRemainingCash,
    factors,
    concerns,
    prepSteps,
  };
}
