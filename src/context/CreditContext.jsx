import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { createDemoProfile } from '../data/demoData.js';
import { STORAGE_KEYS, loadFromStorage, saveToStorage, clearAllCreditLiftData } from '../utils/storage.js';
import { computeFinancialSummary } from '../utils/calculations.js';
import { assessCreditRisks } from '../utils/riskAssessment.js';

const CreditContext = createContext(null);

const DEFAULT_PREFERENCES = {
  currency: 'INR',
  sidebarCollapsed: false,
};

const DEFAULT_REPAYMENT_STATE = {
  selectedPlanId: 'balanced',
  customAmount: null,
};

const DEFAULT_REPORT_REVIEW = {
  checkedItems: {}, // { [itemId]: boolean }
  notes: [], // [{ id, category, accountName, description, severity, status, createdAt }]
};

export function CreditProvider({ children }) {
  const [profile, setProfile] = useState(() => loadFromStorage(STORAGE_KEYS.profile, null));
  const [preferences, setPreferences] = useState(() => ({
    ...DEFAULT_PREFERENCES,
    ...loadFromStorage(STORAGE_KEYS.preferences, {}),
  }));
  const [repaymentState, setRepaymentState] = useState(() => ({
    ...DEFAULT_REPAYMENT_STATE,
    ...loadFromStorage(STORAGE_KEYS.repaymentPlan, {}),
  }));
  const [completedTasks, setCompletedTasks] = useState(() =>
    loadFromStorage(STORAGE_KEYS.completedTasks, {})
  );
  const [reportReview, setReportReview] = useState(() => ({
    ...DEFAULT_REPORT_REVIEW,
    ...loadFromStorage(STORAGE_KEYS.reportReview, {}),
  }));
  const [progressHistory, setProgressHistory] = useState(() =>
    loadFromStorage(STORAGE_KEYS.progressHistory, [])
  );
  const [notificationsRead, setNotificationsRead] = useState(() =>
    loadFromStorage(STORAGE_KEYS.notificationsRead, [])
  );
  const [toasts, setToasts] = useState([]);

  // Persist changes to LocalStorage
  useEffect(() => {
    saveToStorage(STORAGE_KEYS.profile, profile);
  }, [profile]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.preferences, preferences);
  }, [preferences]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.repaymentPlan, repaymentState);
  }, [repaymentState]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.completedTasks, completedTasks);
  }, [completedTasks]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.reportReview, reportReview);
  }, [reportReview]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.progressHistory, progressHistory);
  }, [progressHistory]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.notificationsRead, notificationsRead);
  }, [notificationsRead]);

  const showToast = useCallback((message, tone = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const saveProfile = useCallback(
    (nextProfile, message = 'Financial profile saved locally.') => {
      setProfile({
        ...nextProfile,
        updatedAt: new Date().toISOString(),
      });
      showToast(message, 'success');
    },
    [showToast]
  );

  const loadDemoData = useCallback(() => {
    const demo = createDemoProfile();
    setProfile(demo);
    setRepaymentState({ selectedPlanId: 'balanced', customAmount: null });
    setNotificationsRead([]);
    showToast('Illustrative demo profile loaded across CreditLift.', 'success');
  }, [showToast]);

  const resetDemoData = useCallback(() => {
    const demo = createDemoProfile();
    setProfile(demo);
    setRepaymentState({ selectedPlanId: 'balanced', customAmount: null });
    setCompletedTasks({});
    setReportReview(DEFAULT_REPORT_REVIEW);
    setNotificationsRead([]);
    showToast('Demo data reset to original illustrative values.', 'success');
  }, [showToast]);

  const clearSampleData = useCallback(() => {
    if (profile?.isDemo) {
      setProfile(null);
      setRepaymentState(DEFAULT_REPAYMENT_STATE);
      setCompletedTasks({});
      setNotificationsRead([]);
      showToast('Sample demo data cleared.', 'warning');
    }
  }, [profile, showToast]);

  const resetAllData = useCallback(() => {
    clearAllCreditLiftData();
    setProfile(null);
    setPreferences(DEFAULT_PREFERENCES);
    setRepaymentState(DEFAULT_REPAYMENT_STATE);
    setCompletedTasks({});
    setReportReview(DEFAULT_REPORT_REVIEW);
    setProgressHistory([]);
    setNotificationsRead([]);
    showToast('All local CreditLift data has been cleared.', 'warning');
  }, [showToast]);

  const updatePreferences = useCallback((partial) => {
    setPreferences((prev) => ({ ...prev, ...partial }));
  }, []);

  const updateRepaymentState = useCallback((partial) => {
    setRepaymentState((prev) => ({ ...prev, ...partial }));
  }, []);

  const toggleTaskCompleted = useCallback((taskId) => {
    setCompletedTasks((prev) => ({
      ...prev,
      [taskId]: !prev[taskId],
    }));
  }, []);

  const toggleReportCheckItem = useCallback((itemId) => {
    setReportReview((prev) => ({
      ...prev,
      checkedItems: {
        ...prev.checkedItems,
        [itemId]: !prev.checkedItems[itemId],
      },
    }));
  }, []);

  const addReportNote = useCallback(
    (note) => {
      const entry = {
        ...note,
        id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      setReportReview((prev) => ({
        ...prev,
        notes: [entry, ...prev.notes],
      }));
      showToast('Discrepancy note saved to your review list.', 'success');
    },
    [showToast]
  );

  const updateReportNoteStatus = useCallback((noteId, status) => {
    setReportReview((prev) => ({
      ...prev,
      notes: prev.notes.map((n) => (n.id === noteId ? { ...n, status } : n)),
    }));
  }, []);

  const deleteReportNote = useCallback((noteId) => {
    setReportReview((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== noteId),
    }));
  }, []);

  const addOrUpdateProgressSnapshot = useCallback(
    (snapshot) => {
      setProgressHistory((prev) => {
        const filtered = prev.filter((item) => item.month !== snapshot.month);
        const next = [...filtered, { ...snapshot, savedAt: new Date().toISOString() }];
        return next.sort((a, b) => a.month.localeCompare(b.month));
      });
      showToast(`Progress snapshot saved for ${snapshot.month}.`, 'success');
    },
    [showToast]
  );

  const deleteProgressSnapshot = useCallback((month) => {
    setProgressHistory((prev) => prev.filter((item) => item.month !== month));
    showToast(`Removed snapshot for ${month}.`, 'warning');
  }, [showToast]);

  // Derived dynamic notifications based on current profile & risk findings
  const notifications = useMemo(() => {
    if (!profile) {
      return [
        {
          id: 'notif-setup',
          title: 'Complete Your Financial Profile',
          body: 'Enter your income, cards, and loans—or load demo data—to unlock personalized insights.',
          tone: 'info',
          link: '/profile',
        },
      ];
    }

    const summary = computeFinancialSummary(profile);
    const risks = assessCreditRisks(summary);
    const list = [];

    if (profile.isDemo) {
      list.push({
        id: 'notif-demo-active',
        title: 'Demo Mode Active',
        body: 'You are viewing illustrative sample values. Enter your real figures anytime in Financial Profile.',
        tone: 'warning',
        link: '/profile',
      });
    }

    risks.findings
      .filter((f) => f.severity === 'critical' || f.severity === 'high')
      .slice(0, 3)
      .forEach((f) => {
        list.push({
          id: `notif-${f.id}`,
          title: `${f.severity === 'critical' ? 'Critical' : 'High'}: ${f.category}`,
          body: f.metricLabel,
          tone: f.severity === 'critical' ? 'danger' : 'warning',
          link: '/analyzer',
        });
      });

    if (list.length === 0) {
      list.push({
        id: 'notif-healthy',
        title: 'Credit Indicators Look Steady',
        body: 'No critical or high-severity rule triggers were detected in your current profile.',
        tone: 'success',
        link: '/dashboard',
      });
    }

    return list;
  }, [profile]);

  const unreadNotificationCount = useMemo(
    () => notifications.filter((n) => !notificationsRead.includes(n.id)).length,
    [notifications, notificationsRead]
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotificationsRead(notifications.map((n) => n.id));
  }, [notifications]);

  const value = {
    profile,
    hasProfile: Boolean(profile),
    isDemo: Boolean(profile?.isDemo),
    preferences,
    currency: preferences.currency || 'INR',
    repaymentState,
    completedTasks,
    reportReview,
    progressHistory,
    notifications,
    notificationsRead,
    unreadNotificationCount,
    toasts,
    saveProfile,
    loadDemoData,
    resetDemoData,
    clearSampleData,
    resetAllData,
    updatePreferences,
    updateRepaymentState,
    toggleTaskCompleted,
    toggleReportCheckItem,
    addReportNote,
    updateReportNoteStatus,
    deleteReportNote,
    addOrUpdateProgressSnapshot,
    deleteProgressSnapshot,
    markAllNotificationsRead,
    showToast,
    dismissToast,
  };

  return <CreditContext.Provider value={value}>{children}</CreditContext.Provider>;
}

export function useCredit() {
  const ctx = useContext(CreditContext);
  if (!ctx) {
    throw new Error('useCredit must be used within a CreditProvider');
  }
  return ctx;
}
