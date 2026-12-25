/**
 * Illustrative Demonstration Profile for CreditLift (Phase 1)
 * IMPORTANT: All values below are fictional sample data intended strictly
 * for demonstrating calculations, charts, and planning workflows.
 */

export const PAYMENT_HISTORY_OPTIONS = [
  {
    value: 'excellent',
    label: 'All On-Time (0 missed payments)',
    shortLabel: 'On-Time',
    description: 'Every card bill and loan EMI paid on or before the due date.',
  },
  {
    value: 'minor_delay',
    label: 'Occasional Delay (1 late payment < 30 days)',
    shortLabel: '1 Minor Delay',
    description: 'One recent payment made slightly after the due date.',
  },
  {
    value: 'missed_1_2',
    label: 'Missed 1–2 Payments (30–60 days past due)',
    shortLabel: '1–2 Missed',
    description: 'One or two payments missed in the past 12 months.',
  },
  {
    value: 'missed_3_plus',
    label: 'Multiple Missed Payments (3+ or 90+ days)',
    shortLabel: '3+ Missed',
    description: 'Repeated missed payments or serious delinquency history.',
  },
];

export const EMPTY_PROFILE = {
  fullName: '',
  monthlyIncome: '',
  essentialExpenses: '',
  existingEmis: '',
  monthlySavingsContribution: '',
  currentSavings: '',
  creditScore: '',
  paymentHistory: 'excellent',
  recentHardInquiries: '0',
  accountAgeMonths: '',
  creditCards: [
    {
      id: 'card-initial-1',
      name: '',
      limit: '',
      balance: '',
      apr: '',
    },
  ],
  loans: [],
  isDemo: false,
  updatedAt: null,
};

export function createDemoProfile() {
  return {
    fullName: 'Aarav Mehta (Demo)',
    monthlyIncome: 85000,
    essentialExpenses: 32000,
    existingEmis: 16500,
    monthlySavingsContribution: 8000,
    currentSavings: 68000,
    creditScore: 678,
    paymentHistory: 'missed_1_2',
    recentHardInquiries: 3,
    accountAgeMonths: 34,
    creditCards: [
      {
        id: 'demo-card-1',
        name: 'Horizon Rewards Card',
        limit: 120000,
        balance: 84000,
        apr: 39,
      },
      {
        id: 'demo-card-2',
        name: 'Metro Cashback Card',
        limit: 80000,
        balance: 46000,
        apr: 36,
      },
      {
        id: 'demo-card-3',
        name: 'Everyday Fuel Card',
        limit: 50000,
        balance: 18500,
        apr: 34,
      },
    ],
    loans: [
      {
        id: 'demo-loan-1',
        name: 'Personal Consolidation Loan',
        type: 'unsecured',
        outstanding: 240000,
        emi: 11200,
        interestRate: 13.5,
      },
      {
        id: 'demo-loan-2',
        name: 'Two-Wheeler Loan',
        type: 'secured',
        outstanding: 62000,
        emi: 5300,
        interestRate: 9.8,
      },
    ],
    isDemo: true,
    updatedAt: new Date().toISOString(),
  };
}
