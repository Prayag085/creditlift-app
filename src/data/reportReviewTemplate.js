/**
 * Guided Credit Report Error Review Checklist Template
 * Educational checklist for manual user self-review.
 * Does NOT verify or connect to credit bureau records directly.
 */

export const REPORT_REVIEW_ITEMS = [
  {
    id: 'unknown_accounts',
    category: 'Unknown Loan Accounts',
    question: 'Do you see any loan or credit card accounts you never applied for or opened?',
    whyItMatters:
      'Unknown accounts may indicate identity misuse, clerical misreporting, or an account opened without authorization.',
    evidenceTip: 'Keep copies of your ID proof, credit report page, and any bank communication denying ownership.',
    disputeSteps: [
      'Verify whether the account belongs to a joint borrower, add-on card, or renamed lender.',
      'Contact the reported lender immediately in writing to request application proof.',
      'Raise a formal dispute on the official credit bureau portal referencing the account number.',
    ],
    severity: 'critical',
  },
  {
    id: 'incorrect_overdue',
    category: 'Incorrect Overdue Payments',
    question: 'Are any on-time payments mistakenly marked as delayed (30/60/90+ days past due)?',
    whyItMatters:
      'Even a single incorrectly reported late payment can significantly weigh on a lender’s risk evaluation.',
    evidenceTip: 'Save bank debit statements, UPI/NEFT transaction IDs, or payment confirmation receipts.',
    disputeSteps: [
      'Cross-check the reported payment date against your bank statement and due date.',
      'Submit proof of timely payment to the lender’s grievance desk and ask for bureau rectification.',
      'File a matching dispute with the credit bureau if the lender does not confirm correction.',
    ],
    severity: 'critical',
  },
  {
    id: 'incorrect_balances',
    category: 'Incorrect Account Balances',
    question: 'Does any card or loan show a higher balance or lower credit limit than your latest statement?',
    whyItMatters:
      'Overstated balances or understated limits artificially inflate your credit utilization ratio.',
    evidenceTip: 'Keep your latest monthly billing statement or loan closure/NOC letter.',
    disputeSteps: [
      'Check the "As of" / reporting date—lenders often report balances 30–45 days behind real time.',
      'For closed loans showing open balances, collect the No Objection Certificate (NOC) from the lender.',
      'Request an updated balance correction from the lender and bureau with statement evidence.',
    ],
    severity: 'high',
  },
  {
    id: 'duplicate_accounts',
    category: 'Duplicate Accounts',
    question: 'Is the same credit card, personal loan, or refinanced account listed twice as active?',
    whyItMatters:
      'Duplicate entries double-count your debt exposure and inflate total repayment obligations.',
    evidenceTip: 'Highlight both account entries, lender names, opening dates, and sanction amounts.',
    disputeSteps: [
      'Compare account open dates, sanctioned amounts, and loan account numbers carefully.',
      'Ask the lender in writing to clarify which entry is canonical and close the duplicate tradeline.',
      'Raise a "Duplicate Account" dispute with the credit bureau attaching both entries.',
    ],
    severity: 'high',
  },
  {
    id: 'suspicious_inquiries',
    category: 'Suspicious Hard Inquiries',
    question: 'Are there recent hard credit inquiries from lenders you did not authorize?',
    whyItMatters:
      'Multiple unauthorized hard inquiries can suggest aggressive broker submissions or attempted fraud.',
    evidenceTip: 'Record the inquiry date, lender name, inquiry type, and amount mentioned.',
    disputeSteps: [
      'Confirm whether the inquiry came from a partner lender behind a co-branded card or fintech app.',
      'Contact the inquiring institution asking for written consent records.',
      'Report unauthorized inquiries to the bureau dispute center and monitor future reports.',
    ],
    severity: 'moderate',
  },
  {
    id: 'incorrect_personal_info',
    category: 'Incorrect Personal Information',
    question: 'Are there spelling errors, wrong PAN/ID details, old addresses, or unfamiliar phone numbers?',
    whyItMatters:
      'Mismatched personal details can cause mixed credit files or delay verification during genuine applications.',
    evidenceTip: 'Prepare self-attested copies of standard government ID and current address proof.',
    disputeSteps: [
      'Review name, date of birth, tax ID, contact numbers, emails, and residential addresses.',
      'Update primary contact details directly with your active banks first.',
      'Submit a demographic correction request through the credit bureau’s official portal.',
    ],
    severity: 'moderate',
  },
];
