import { formatPercent } from './formatters.js';

/**
 * Transparent Rule-Based Credit Health Risk Analyzer.
 * IMPORTANT: These educational rules highlight financial risk factors only
 * and do NOT claim to reproduce the official CIBIL scoring algorithm.
 */

const SEVERITY_RANK = {
  critical: 4,
  high: 3,
  moderate: 2,
  low: 1,
};

export function assessCreditRisks(summary) {
  if (!summary) return { findings: [], overallLevel: 'low', counts: {}, healthIndex: 0 };

  const findings = [];

  // 1. Credit Utilization Rule
  if (summary.hasCards) {
    const util = summary.overallUtilization;
    if (util > 75) {
      findings.push({
        id: 'util_critical',
        category: 'High Credit Utilization',
        severity: 'critical',
        metricLabel: `${formatPercent(util)} utilized`,
        ruleBasis: 'Educational guideline: > 75% overall card utilization',
        explanation:
          'Your revolving credit card balances consume more than three-quarters of your combined credit limit, leaving very little available credit cushion.',
        whyItMatters:
          'Lenders often view near-maxed credit limits as a sign of cash-flow stress, and high interest rates make balances compound rapidly.',
        suggestedAction:
          'Prioritize extra monthly repayments toward your highest-utilization cards until overall usage moves under 30%. Avoid putting new discretionary spends on high-balance cards.',
      });
    } else if (util > 50) {
      findings.push({
        id: 'util_high',
        category: 'High Credit Utilization',
        severity: 'high',
        metricLabel: `${formatPercent(util)} utilized`,
        ruleBasis: 'Educational guideline: 50%–75% overall card utilization',
        explanation:
          'More than half of your total credit card limit is currently used. One or more individual cards may also be carrying elevated balances.',
        whyItMatters:
          'Sustained utilization above 50% can increase financial strain and weigh negatively on creditworthiness evaluations.',
        suggestedAction:
          'Use the Utilization Optimizer to map an affordable paydown target—first under 50%, then toward the 30% educational guideline.',
      });
    } else if (util > 30) {
      findings.push({
        id: 'util_moderate',
        category: 'High Credit Utilization',
        severity: 'moderate',
        metricLabel: `${formatPercent(util)} utilized`,
        ruleBasis: 'Educational guideline: 30%–50% overall card utilization',
        explanation:
          'Your credit utilization is moderately above the commonly cited 30% educational guideline.',
        whyItMatters:
          'Keeping utilization lower generally signals comfortable repayment headroom, though 30% is not a guaranteed score threshold.',
        suggestedAction:
          'Make a mid-cycle payment or trim balance growth to gradually bring overall usage under 30%.',
      });
    } else {
      findings.push({
        id: 'util_low',
        category: 'Credit Utilization',
        severity: 'low',
        metricLabel: `${formatPercent(util)} utilized`,
        ruleBasis: 'Educational guideline: ≤ 30% overall card utilization',
        explanation:
          'Your overall credit card utilization sits within the commonly recommended 30% guideline.',
        whyItMatters:
          'Low utilization preserves borrowing capacity and helps minimize costly revolving interest if paid in full.',
        suggestedAction:
          'Maintain statement balances below 30% and continue paying full statement dues before each due date.',
      });
    }
  } else {
    findings.push({
      id: 'util_none',
      category: 'Credit Utilization',
      severity: 'low',
      metricLabel: 'No cards entered',
      ruleBasis: 'No active credit cards recorded in profile',
      explanation:
        'You have not listed any active credit cards, so revolving utilization cannot currently be measured.',
      whyItMatters:
        'Having no revolving history can sometimes limit the depth of your credit profile, though you avoid card interest risk.',
      suggestedAction:
        'If you hold credit cards, add them in Financial Profile to unlock utilization tracking and paydown optimization.',
    });
  }

  // 2. Payment History Rule
  switch (summary.paymentHistory) {
    case 'missed_3_plus':
      findings.push({
        id: 'payment_critical',
        category: 'Missed Payment History',
        severity: 'critical',
        metricLabel: '3+ missed / 90+ days',
        ruleBasis: 'User-reported repayment history status',
        explanation:
          'Multiple missed payments or serious past-due records represent the single highest-impact warning sign in personal credit planning.',
        whyItMatters:
          'Payment track record strongly signals reliability to lenders and can remain visible on credit reports for years.',
        suggestedAction:
          'Immediately automate minimum dues or EMIs on all accounts, clear overdue arrears first, and review your credit report for any inaccurate late marks.',
      });
      break;
    case 'missed_1_2':
      findings.push({
        id: 'payment_high',
        category: 'Missed Payment History',
        severity: 'high',
        metricLabel: '1–2 missed payments',
        ruleBasis: 'User-reported repayment history status',
        explanation:
          'Recent missed payments indicate temporary repayment disruption or due-date tracking gaps.',
        whyItMatters:
          'Even one or two 30–60 day late entries can reduce lender confidence and increase scrutiny on future loan applications.',
        suggestedAction:
          'Set up auto-debit reminders 5 days before every due date and maintain an unbroken streak of on-time payments moving forward.',
      });
      break;
    case 'minor_delay':
      findings.push({
        id: 'payment_moderate',
        category: 'Payment Timeliness',
        severity: 'moderate',
        metricLabel: 'Occasional minor delay',
        ruleBasis: 'User-reported repayment history status',
        explanation:
          'You reported an occasional payment made shortly after the due date.',
        whyItMatters:
          'Delays can trigger late fees, interest spikes, and escalate into reportable delinquencies if they extend past 30 days.',
        suggestedAction:
          'Align billing dates with your salary credit date and enable automated bill alerts to prevent accidental late payments.',
      });
      break;
    default:
      findings.push({
        id: 'payment_low',
        category: 'Payment History',
        severity: 'low',
        metricLabel: 'All on-time',
        ruleBasis: 'User-reported repayment history status',
        explanation:
          'Consistent on-time repayment across credit cards and loans is a strong foundation for credit health.',
        whyItMatters:
          'Lenders prioritize borrowers who demonstrate reliable payment discipline over time.',
        suggestedAction:
          'Keep automated reminders active and continue paying on or before every due date.',
      });
      break;
  }

  // 3. Debt Burden (DTI) Rule
  const dti = summary.dtiRatio;
  if (dti > 50) {
    findings.push({
      id: 'dti_critical',
      category: 'Excessive Debt Burden',
      severity: 'critical',
      metricLabel: `${formatPercent(dti)} EMI-to-income`,
      ruleBasis: 'Educational guideline: > 50% Debt-to-Income ratio',
      explanation:
        'Over half of your monthly income is committed directly to existing loan EMIs before essential living costs and savings.',
      whyItMatters:
        'High fixed obligations leave very little cushion for unexpected expenses and raise default risk if income fluctuates.',
      suggestedAction:
        'Avoid taking any new loans. Focus on accelerating high-interest debt reduction or exploring official lender restructuring if cash flow is negative.',
    });
  } else if (dti > 36) {
    findings.push({
      id: 'dti_high',
      category: 'Excessive Debt Burden',
      severity: 'high',
      metricLabel: `${formatPercent(dti)} EMI-to-income`,
      ruleBasis: 'Educational guideline: 36%–50% Debt-to-Income ratio',
      explanation:
        'Your fixed monthly debt obligations consume a sizable portion of your monthly income, limiting flexibility.',
      whyItMatters:
        'Many lenders evaluate fixed-obligation ratios cautiously once they exceed roughly 36%–40% of net monthly income.',
      suggestedAction:
        'Hold off on new EMIs and direct a sustainable share of surplus monthly cash toward clearing revolving or short-tenure debts.',
    });
  } else if (dti > 20) {
    findings.push({
      id: 'dti_moderate',
      category: 'Debt Burden (DTI)',
      severity: 'moderate',
      metricLabel: `${formatPercent(dti)} EMI-to-income`,
      ruleBasis: 'Educational guideline: 20%–36% Debt-to-Income ratio',
      explanation:
        'Your existing EMI commitments are within a manageable range but leave less room if additional debt is added.',
      whyItMatters:
        'Keeping fixed EMIs predictable helps protect monthly savings and emergency preparedness.',
        suggestedAction:
          'Avoid stacking unnecessary new EMIs and periodically review high-interest unsecured obligations.',
    });
  } else {
    findings.push({
      id: 'dti_low',
      category: 'Debt Burden (DTI)',
      severity: 'low',
      metricLabel: `${formatPercent(dti)} EMI-to-income`,
      ruleBasis: 'Educational guideline: ≤ 20% Debt-to-Income ratio',
      explanation:
        'Your fixed loan EMI obligations take a relatively modest share of your monthly income.',
      whyItMatters:
        'Low debt-to-income gives you strong financial resilience and capacity for savings or strategic debt payoff.',
      suggestedAction:
        'Keep obligations conservative and channel surplus cash toward clearing any lingering credit card balances and emergency reserves.',
    });
  }

  // 4. Recent Hard Inquiries Rule
  const inquiries = summary.recentHardInquiries;
  if (inquiries >= 5) {
    findings.push({
      id: 'inq_high',
      category: 'Recent Hard Inquiries',
      severity: 'high',
      metricLabel: `${inquiries} inquiries`,
      ruleBasis: 'Educational guideline: 5+ recent hard inquiries',
      explanation:
        'A high number of recent credit applications suggests frequent borrowing attempts in a short period.',
      whyItMatters:
        'Concentrated hard inquiries can signal credit-seeking stress to lenders reviewing a new application.',
      suggestedAction:
        'Pause all non-essential credit card and loan applications for the next 6–12 months and inspect your report for unauthorized inquiries.',
    });
  } else if (inquiries >= 3) {
    findings.push({
      id: 'inq_moderate',
      category: 'Recent Hard Inquiries',
      severity: 'moderate',
      metricLabel: `${inquiries} inquiries`,
      ruleBasis: 'Educational guideline: 3–4 recent hard inquiries',
      explanation:
        'You have multiple recent hard inquiries on record, which warrants spacing out future applications.',
      whyItMatters:
        'Avoiding clustered credit applications helps stabilize your borrowing profile over time.',
      suggestedAction:
        'Refrain from applying for new credit lines until existing balances and utilization are brought down comfortably.',
    });
  } else {
    findings.push({
      id: 'inq_low',
      category: 'Recent Hard Inquiries',
      severity: 'low',
      metricLabel: `${inquiries} ${inquiries === 1 ? 'inquiry' : 'inquiries'}`,
      ruleBasis: 'Educational guideline: 0–2 recent hard inquiries',
      explanation:
        'Your recent credit inquiry activity appears restrained and low-risk.',
      whyItMatters:
        'Applying selectively demonstrates measured borrowing behavior.',
      suggestedAction:
        'Continue checking eligibility before submitting formal applications and review inquiries periodically.',
    });
  }

  // 5. Credit Mix Rule
  const hasSecured = summary.securedLoans.length > 0;
  const hasUnsecured = summary.unsecuredLoans.length > 0 || summary.hasCards;
  const unsecuredShare =
    summary.totalDebtOutstanding > 0
      ? (summary.unsecuredBalance / summary.totalDebtOutstanding) * 100
      : 0;

  if (summary.activeAccountCount === 0) {
    findings.push({
      id: 'mix_none',
      category: 'Credit Mix',
      severity: 'moderate',
      metricLabel: 'No accounts listed',
      ruleBasis: 'No secured or unsecured accounts entered',
      explanation:
        'No active credit cards or loans are listed in your profile yet.',
      whyItMatters:
        'A balanced history of credit types helps lenders understand repayment consistency across different obligations.',
      suggestedAction:
        'Add all active cards and loans in Financial Profile for a complete credit mix review. Avoid opening debt solely to chase credit mix.',
    });
  } else if (!hasSecured && hasUnsecured && summary.totalDebtOutstanding > 0 && unsecuredShare > 85) {
    findings.push({
      id: 'mix_unsecured_heavy',
      category: 'Credit Mix',
      severity: 'moderate',
      metricLabel: '100% unsecured exposure',
      ruleBasis: 'Educational guideline: Balance of secured vs unsecured credit',
      explanation:
        'Your recorded debt consists entirely of unsecured credit (credit cards and/or personal loans) with no secured installment loan.',
      whyItMatters:
        'Unsecured debt generally carries higher interest rates and offers lenders slightly less diversification context than a mixed profile.',
      suggestedAction:
        'Do not take a secured loan just to change your mix. Focus first on reducing high-interest unsecured card balances.',
    });
  } else if (hasSecured && hasUnsecured) {
    findings.push({
      id: 'mix_balanced',
      category: 'Credit Mix',
      severity: 'low',
      metricLabel: `${summary.securedLoans.length} secured · ${summary.unsecuredLoans.length + summary.cards.length} unsecured`,
      ruleBasis: 'Presence of both secured and unsecured credit lines',
      explanation:
        'Your profile reflects a mix of secured installment debt and unsecured credit facilities.',
      whyItMatters:
        'Demonstrating responsible management across different credit types generally supports a well-rounded profile.',
      suggestedAction:
        'Focus on steady repayments across both account types and avoid unnecessary new accounts.',
    });
  } else {
    findings.push({
      id: 'mix_simple',
      category: 'Credit Mix',
      severity: 'low',
      metricLabel: hasSecured ? 'Secured only' : 'Light unsecured',
      ruleBasis: 'Active credit account composition',
      explanation:
        'Your credit mix is simple and easy to track with limited account complexity.',
      whyItMatters:
        'Simpler debt structures often reduce the chance of missed payments while you focus on core financial goals.',
      suggestedAction:
        'Keep existing accounts in good standing rather than opening extra credit lines unnecessarily.',
    });
  }

  // 6. Financial Affordability & Cash Buffer Rule
  const { remaining, isDeficit } = summary.budget;
  const emergencyMonths = summary.emergencyMonths;
  if (isDeficit) {
    findings.push({
      id: 'afford_critical',
      category: 'Financial Affordability',
      severity: 'critical',
      metricLabel: 'Monthly cash deficit',
      ruleBasis: 'Income − Expenses − EMIs − Savings < 0',
      explanation:
        'Your planned monthly spending, EMIs, and savings contributions exceed your monthly income.',
      whyItMatters:
        'A recurring monthly deficit often forces reliance on credit cards or missed payments, creating a debt spiral.',
      suggestedAction:
        'Immediately review essential/discretionary expenses and temporarily scale back non-essential savings until monthly cash flow is positive.',
    });
  } else if (emergencyMonths < 2) {
    findings.push({
      id: 'afford_high',
      category: 'Financial Affordability',
      severity: 'high',
      metricLabel: `${emergencyMonths.toFixed(1)} mo emergency buffer`,
      ruleBasis: 'Educational guideline: < 2 months essential expense buffer',
      explanation:
        'Your current savings cover less than two months of essential living expenses and EMIs.',
      whyItMatters:
        'Without a safety cushion, even one unexpected medical or income shock can trigger missed EMIs or high-interest borrowing.',
      suggestedAction:
        'Keep a balanced split between debt repayment and building at least 3 months of essential expenses in liquid savings.',
    });
  } else if (remaining < summary.income * 0.08 || emergencyMonths < 3) {
    findings.push({
      id: 'afford_moderate',
      category: 'Financial Affordability',
      severity: 'moderate',
      metricLabel: `${emergencyMonths.toFixed(1)} mo emergency buffer`,
      ruleBasis: 'Thin monthly surplus (< 8% of income) or < 3 mo savings',
      explanation:
        'Your monthly budget stays positive, but extra repayment headroom or emergency savings cushion is modest.',
      whyItMatters:
        'Thin cash margins make aggressive repayment plans risky and unsustainable over multiple months.',
      suggestedAction:
        'Select a Conservative or Balanced repayment plan rather than committing all remaining cash to extra debt payments.',
    });
  } else {
    findings.push({
      id: 'afford_low',
      category: 'Financial Affordability',
      severity: 'low',
      metricLabel: `${emergencyMonths.toFixed(1)} mo emergency buffer`,
      ruleBasis: 'Positive monthly surplus and ≥ 3 months emergency buffer',
      explanation:
        'Your monthly income comfortably covers essentials, EMIs, and savings while keeping a healthy safety cushion.',
      whyItMatters:
        'Strong cash flow lets you reduce debt predictably without sacrificing financial stability.',
      suggestedAction:
        'Direct a disciplined portion of your surplus toward high-interest balances using the Smart Repayment Optimizer.',
    });
  }

  // Sort highest severity first
  findings.sort((a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity]);

  const counts = {
    critical: findings.filter((f) => f.severity === 'critical').length,
    high: findings.filter((f) => f.severity === 'high').length,
    moderate: findings.filter((f) => f.severity === 'moderate').length,
    low: findings.filter((f) => f.severity === 'low').length,
  };

  let overallLevel = 'low';
  if (counts.critical > 0) overallLevel = 'critical';
  else if (counts.high > 0) overallLevel = 'high';
  else if (counts.moderate >= 2) overallLevel = 'moderate';

  // Transparent rule-based wellness indicator (0–100, NOT a credit bureau score!)
  const penalty =
    counts.critical * 22 + counts.high * 13 + counts.moderate * 6;
  const healthIndex = Math.max(15, Math.min(100, 100 - penalty));

  return {
    findings,
    counts,
    overallLevel,
    healthIndex,
  };
}
