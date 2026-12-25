import { formatCurrency, formatPercent } from './formatters.js';

/**
 * Personalized Credit Recovery Plan Generator.
 * Dynamically creates prioritized, actionable tasks tailored to the user's
 * actual financial profile and detected risk findings.
 */

export function generateRecoveryPlan(summary, riskReport, currency = 'INR') {
  if (!summary || !riskReport) return [];

  const tasks = [];

  // 1. Negative cash flow (urgent stabilization)
  if (summary.budget.isDeficit) {
    tasks.push({
      id: 'task_cashflow_stabilize',
      title: 'Eliminate Monthly Cash-Flow Deficit',
      priority: 'Critical',
      priorityRank: 4,
      cadence: 'Weekly',
      category: 'Affordability',
      whyForYou: `Your monthly outflows exceed income by ${formatCurrency(Math.abs(summary.budget.remaining), currency)}.`,
      actionSteps: [
        'List all non-essential subscriptions and variable expenses to trim immediately.',
        'Pause extra discretionary purchases until monthly cash flow turns positive.',
        'Use the What-If Simulator to test a sustainable expense and savings target.',
      ],
      metricTarget: 'Remaining monthly cash ≥ 0',
    });
  }

  // 2. Payment history remediation
  if (summary.paymentHistory === 'missed_3_plus' || summary.paymentHistory === 'missed_1_2') {
    tasks.push({
      id: 'task_autopay_recovery',
      title: 'Lock In Zero Missed Payments With Auto-Debit',
      priority: 'Critical',
      priorityRank: 4,
      cadence: 'Monthly',
      category: 'Payment History',
      whyForYou: `You reported past missed payments (${summary.paymentHistory === 'missed_3_plus' ? '3+ missed' : '1–2 missed'}).`,
      actionSteps: [
        'Enable auto-debit for at least the minimum due on every card and full EMI on every loan.',
        'Set calendar reminders 5 days prior to each due date as a backup.',
        'Clear any currently overdue arrears before allocating extra cash elsewhere.',
      ],
      metricTarget: '6+ consecutive on-time monthly cycles',
    });
  } else if (summary.paymentHistory === 'minor_delay') {
    tasks.push({
      id: 'task_due_date_alignment',
      title: 'Align Bill Due Dates With Income Schedule',
      priority: 'Moderate',
      priorityRank: 2,
      cadence: 'Monthly',
      category: 'Payment History',
      whyForYou: 'An occasional late payment was recorded in your profile.',
      actionSteps: [
        'Request billing cycle adjustments so dues fall 5–10 days after income credit.',
        'Set automatic bank alerts before every card statement due date.',
      ],
      metricTarget: '100% on-time payments',
    });
  } else {
    tasks.push({
      id: 'task_maintain_ontime',
      title: 'Maintain Your On-Time Repayment Streak',
      priority: 'Maintenance',
      priorityRank: 1,
      cadence: 'Monthly',
      category: 'Payment History',
      whyForYou: 'Your payment history is currently on-time—keep protecting this strongest habit.',
      actionSteps: [
        'Verify auto-debit confirmations after each monthly salary date.',
        'Pay full credit card statement balances whenever possible to avoid interest.',
      ],
      metricTarget: '0 late fees or missed dues',
    });
  }

  // 3. Credit utilization reduction (tailored to exact balance & highest card)
  if (summary.hasCards && summary.overallUtilization > 30) {
    const highestCard = [...summary.cards].sort((a, b) => b.utilization - a.utilization)[0];
    const targetLabel = summary.overallUtilization > 50 ? 'below 50% first, then 30%' : 'below 30%';
    tasks.push({
      id: 'task_reduce_utilization',
      title: `Reduce Credit Utilization ${targetLabel}`,
      priority: summary.overallUtilization > 75 ? 'Critical' : summary.overallUtilization > 50 ? 'High' : 'Moderate',
      priorityRank: summary.overallUtilization > 75 ? 4 : summary.overallUtilization > 50 ? 3 : 2,
      cadence: 'Monthly',
      category: 'Utilization',
      whyForYou: `Overall utilization is ${formatPercent(summary.overallUtilization)} (${formatCurrency(summary.paydownTo30, currency)} needed to reach 30%).${
        highestCard ? ` ${highestCard.name} is highest at ${formatPercent(highestCard.utilization)}.` : ''
      }`,
      actionSteps: [
        highestCard
          ? `Direct extra card repayments toward ${highestCard.name} first.`
          : 'Direct extra repayments to the card with the highest utilization percentage.',
        'Move recurring everyday purchases to debit/UPI temporarily while paying balances down.',
        'Check your target inside the Utilization Optimizer before each billing cycle.',
      ],
      metricTarget: 'Overall utilization ≤ 30% guideline',
    });
  }

  // 4. Individual maxed-out card check (when overall <= 30% but one card > 50%)
  const hotCard = summary.cards.find((c) => c.utilization > 50);
  if (summary.hasCards && summary.overallUtilization <= 30 && hotCard) {
    tasks.push({
      id: 'task_balance_single_card',
      title: `Lower Balance on ${hotCard.name}`,
      priority: 'Moderate',
      priorityRank: 2,
      cadence: 'Monthly',
      category: 'Utilization',
      whyForYou: `Although overall utilization is ${formatPercent(summary.overallUtilization)}, ${hotCard.name} sits at ${formatPercent(hotCard.utilization)}.`,
      actionSteps: [
        `Shift new spending away from ${hotCard.name} until its usage drops below 30%.`,
        'Make an extra repayment before the statement generation date.',
      ],
      metricTarget: `${hotCard.name} utilization ≤ 30%`,
    });
  }

  // 5. Hard inquiries cooldown
  if (summary.recentHardInquiries >= 3) {
    tasks.push({
      id: 'task_pause_applications',
      title: 'Pause New Credit Card & Loan Applications',
      priority: summary.recentHardInquiries >= 5 ? 'High' : 'Moderate',
      priorityRank: summary.recentHardInquiries >= 5 ? 3 : 2,
      cadence: 'Weekly',
      category: 'Inquiries',
      whyForYou: `You reported ${summary.recentHardInquiries} recent hard credit inquiries.`,
      actionSteps: [
        'Decline unsolicited instant loan and pre-approved card offers requiring hard checks.',
        'Wait 6–12 months before submitting any major new credit application.',
        'Verify every inquiry listed on your latest credit report is authorized.',
      ],
      metricTarget: '0 new unnecessary inquiries',
    });
  }

  // 6. Debt-to-income / avoid new debt
  if (summary.dtiRatio > 36) {
    tasks.push({
      id: 'task_avoid_new_debt',
      title: 'Freeze Additional EMIs & Reduce Debt Burden',
      priority: summary.dtiRatio > 50 ? 'Critical' : 'High',
      priorityRank: summary.dtiRatio > 50 ? 4 : 3,
      cadence: 'Monthly',
      category: 'Debt Burden',
      whyForYou: `Your EMI-to-income ratio is ${formatPercent(summary.dtiRatio)}, consuming a large portion of monthly income.`,
      actionSteps: [
        'Avoid buy-now-pay-later or consumer durable EMIs until existing loans decline.',
        'Track your Balanced Plan inside the Smart Repayment Optimizer.',
        'Review whether any high-interest unsecured loan has favorable prepayment terms.',
      ],
      metricTarget: 'DTI ratio trending below 36%',
    });
  }

  // 7. Affordable budget discipline
  tasks.push({
    id: 'task_affordable_budget',
    title: 'Follow an Affordable Monthly Repayment Budget',
    priority: summary.budget.remaining > 0 ? 'Moderate' : 'High',
    priorityRank: summary.budget.remaining > 0 ? 2 : 3,
    cadence: 'Monthly',
    category: 'Budgeting',
    whyForYou:
      summary.budget.remaining > 0
        ? `Estimated remaining budget is ${formatCurrency(summary.budget.remaining, currency)}/month—reserve a cushion before committing to repayments.`
        : 'Establishing a realistic monthly surplus prevents reliance on revolving credit.',
    actionSteps: [
      'Choose either the Conservative or Balanced plan in Smart Repayment Optimizer.',
      'Re-check weekly discretionary spending to keep at least 5%–10% income unallocated.',
    ],
    metricTarget: 'Positive surplus kept every month',
  });

  // 8. Emergency savings buffer
  if (summary.emergencyMonths < 3) {
    tasks.push({
      id: 'task_emergency_savings',
      title: 'Build a 3-Month Emergency Savings Cushion',
      priority: summary.emergencyMonths < 1.5 ? 'High' : 'Moderate',
      priorityRank: summary.emergencyMonths < 1.5 ? 3 : 2,
      cadence: 'Monthly',
      category: 'Savings',
      whyForYou: `Current savings (${formatCurrency(summary.currentSavings, currency)}) cover roughly ${summary.emergencyMonths.toFixed(1)} months of essential expenses and EMIs.`,
      actionSteps: [
        'Keep your monthly savings contribution active in a liquid emergency account.',
        'Avoid draining emergency reserves completely to chase a one-time card paydown.',
      ],
      metricTarget: '≥ 3 months essential expenses saved',
    });
  }

  // 9. Credit report review (especially valuable if missed payments or inquiries exist)
  tasks.push({
    id: 'task_report_audit',
    title: 'Review Your Credit Report for Discrepancies',
    priority:
      summary.paymentHistory !== 'excellent' || summary.recentHardInquiries >= 3
        ? 'High'
        : 'Maintenance',
    priorityRank:
      summary.paymentHistory !== 'excellent' || summary.recentHardInquiries >= 3 ? 3 : 1,
    cadence: 'Monthly',
    category: 'Report Hygiene',
    whyForYou:
      summary.paymentHistory !== 'excellent' || summary.recentHardInquiries >= 3
        ? 'Because you noted missed payments or multiple inquiries, checking for misreported entries is especially worthwhile.'
        : 'Periodic self-reviews catch clerical errors or unauthorized accounts early.',
    actionSteps: [
      'Download your official personal report directly from an authorized credit bureau.',
      'Use the Credit Report Error Review checklist to flag unknown accounts or wrong balances.',
      'Keep payment receipts handy to raise disputes promptly if errors appear.',
    ],
    metricTarget: 'Complete 6-point report review checklist',
  });

  // 10. Periodic credit health check-in
  tasks.push({
    id: 'task_monthly_tracking',
    title: 'Log Monthly Snapshot in Progress Tracker',
    priority: 'Maintenance',
    priorityRank: 1,
    cadence: 'Monthly',
    category: 'Tracking',
    whyForYou: 'Consistent month-over-month tracking confirms whether your debt and utilization are genuinely improving.',
    actionSteps: [
      'Update balances in Financial Profile at the end of each billing cycle.',
      'Save a snapshot inside Progress Tracker to compare against last month.',
    ],
    metricTarget: '1 verified snapshot per month',
  });

  return tasks.sort((a, b) => b.priorityRank - a.priorityRank);
}
