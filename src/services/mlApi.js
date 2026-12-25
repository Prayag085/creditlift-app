/**
 * CreditLift — ML Backend API Client
 * Communicates with the FastAPI service hosting the trained Random Forest model.
 * Uses VITE_ML_API_URL in production (e.g., Render) and falls back to localhost:8000 for local dev.
 */

const DEFAULT_BASE_URL = 'http://localhost:8000';
export const ML_API_BASE_URL = (import.meta.env.VITE_ML_API_URL || DEFAULT_BASE_URL).replace(/\/+$/, '');
export const IS_LOCAL_ML_API = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(ML_API_BASE_URL);

async function requestJson(path, options = {}, timeoutMs = 45000) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${ML_API_BASE_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(options.headers || {}),
      },
      signal: controller.signal,
    });

    let data = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }

    if (!response.ok) {
      const detail =
        typeof data?.detail === 'string'
          ? data.detail
          : Array.isArray(data?.detail)
            ? data.detail.map((d) => `${d.loc?.slice(1).join('.') || 'field'}: ${d.msg}`).join('; ')
            : `Request failed with status ${response.status}.`;
      const error = new Error(detail);
      error.status = response.status;
      throw error;
    }

    return data;
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error(
        IS_LOCAL_ML_API
          ? 'The local ML backend request timed out. Confirm FastAPI is running on port 8000.'
          : 'The ML backend took too long to respond. Free-tier hosting may be waking up—please click Retry Connection.'
      );
    }
    if (err instanceof TypeError) {
      throw new Error(
        IS_LOCAL_ML_API
          ? `Could not connect to the ML backend at ${ML_API_BASE_URL}. Start FastAPI using "uvicorn app.main:app --reload --port 8000" inside ml-backend/.`
          : `Could not reach the ML backend service at ${ML_API_BASE_URL}. The server may be starting up or temporarily unavailable—please try again in a few seconds.`
      );
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
  }
}

export function fetchMLHealth() {
  return requestJson('/health', { method: 'GET' }, 45000);
}

export function fetchMLModelInfo() {
  return requestJson('/model-info', { method: 'GET' }, 30000);
}

export function predictCreditRiskML(payload) {
  return requestJson(
    '/predict-credit-risk',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    45000
  );
}
