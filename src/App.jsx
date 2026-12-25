import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { CreditProvider } from './context/CreditContext.jsx';
import ToastContainer from './components/common/ToastContainer.jsx';

import LandingPage from './pages/LandingPage.jsx';
import Dashboard from './pages/Dashboard.jsx';
import FinancialProfile from './pages/FinancialProfile.jsx';
import CreditAnalyzer from './pages/CreditAnalyzer.jsx';
import UtilizationOptimizer from './pages/UtilizationOptimizer.jsx';
import RepaymentOptimizer from './pages/RepaymentOptimizer.jsx';
import WhatIfSimulator from './pages/WhatIfSimulator.jsx';
import RecoveryPlan from './pages/RecoveryPlan.jsx';
import ReportReview from './pages/ReportReview.jsx';
import ProgressTracker from './pages/ProgressTracker.jsx';
import LoanReadiness from './pages/LoanReadiness.jsx';
import MLCreditRiskAnalyzer from './pages/MLCreditRiskAnalyzer.jsx';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <CreditProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/profile" element={<FinancialProfile />} />
          <Route path="/analyzer" element={<CreditAnalyzer />} />
          <Route path="/utilization" element={<UtilizationOptimizer />} />
          <Route path="/repayment" element={<RepaymentOptimizer />} />
          <Route path="/simulator" element={<WhatIfSimulator />} />
          <Route path="/recovery-plan" element={<RecoveryPlan />} />
          <Route path="/report-review" element={<ReportReview />} />
          <Route path="/progress" element={<ProgressTracker />} />
          <Route path="/loan-readiness" element={<LoanReadiness />} />
          <Route path="/ml-risk" element={<MLCreditRiskAnalyzer />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <ToastContainer />
      </BrowserRouter>
    </CreditProvider>
  );
}
