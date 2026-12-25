/**
 * Safe LocalStorage persistence helper for CreditLift Phase 1.
 * All data remains strictly on the user's device.
 */

export const STORAGE_KEYS = {
  profile: 'creditlift_profile_v1',
  preferences: 'creditlift_preferences_v1',
  repaymentPlan: 'creditlift_repayment_plan_v1',
  completedTasks: 'creditlift_completed_tasks_v1',
  reportReview: 'creditlift_report_review_v1',
  progressHistory: 'creditlift_progress_history_v1',
  notificationsRead: 'creditlift_notifications_read_v1',
};

export function loadFromStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function saveToStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeFromStorage(key) {
  try {
    window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export function clearAllCreditLiftData() {
  Object.values(STORAGE_KEYS).forEach((key) => removeFromStorage(key));
}
