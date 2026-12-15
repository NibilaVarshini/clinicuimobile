import axios from 'axios';
import { API_BASE_URL, API_TIMEOUT } from '../constants/config';

// Single axios instance for the backend.
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT,
  headers: { 'Content-Type': 'application/json' },
});

let authToken = null;
let onUnauthorized = null;
let refreshHandler = null;
let refreshing = null;

/** Called by AuthContext whenever the session changes. */
export function setAuthToken(token) {
  authToken = token;
}

/** AuthContext registers a logout callback for 401 responses. */
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

/**
 * AuthContext registers a function that swaps the refresh token for a new
 * access token. It resolves true on success, false otherwise.
 */
export function setRefreshHandler(handler) {
  refreshHandler = handler;
}

/** One refresh at a time: parallel 401s wait for the same attempt. */
function refreshOnce() {
  if (!refreshing) {
    refreshing = Promise.resolve()
      .then(() => refreshHandler())
      .catch(() => false)
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

const serverLabel = API_BASE_URL.replace(/^https?:\/\//, '').split('/')[0];

/** Turns a FastAPI / generic error body into one readable sentence. */
export function errorMessage(error) {
  if (!error.response) {
    if (error.code === 'ECONNABORTED') return 'The server took too long to respond. Please try again.';
    return `Cannot reach the server at ${serverLabel}. Is the API running?`;
  }
  const body = error.response.data || {};
  const { detail } = body;
  if (Array.isArray(detail)) {
    // FastAPI 422: [{ loc: ['body', 'email'], msg: '...' }, ...]
    return detail
      .map(d => {
        const field = Array.isArray(d.loc) ? d.loc[d.loc.length - 1] : null;
        return field && field !== 'body' ? `${field}: ${d.msg}` : d.msg;
      })
      .filter(Boolean)
      .join('\n');
  }
  if (typeof detail === 'string') return detail;
  if (Array.isArray(body.errors) && body.errors.length) {
    // Express/Joi: { message, errors: [{ field, message }, ...] }
    return body.errors
      .map(e => (typeof e === 'string' ? e : e?.message))
      .filter(Boolean)
      .join('\n');
  }
  if (typeof body.message === 'string') return body.message;
  if (typeof body.error === 'string') return body.error;
  return error.message || 'Something went wrong';
}

apiClient.interceptors.request.use(config => {
  if (authToken) {
    config.headers.Authorization = `Bearer ${authToken}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  response => response,
  async error => {
    const status = error.response?.status;
    const config = error.config;
    // A 401 from an auth call (wrong password, bad reset code) is not an
    // expired session, so it must not log the user out.
    const isAuthCall = /^\/?auth\//.test(config?.url || '');
    if (status === 401 && !isAuthCall) {
      // The access token is short-lived: refresh it once and retry the request.
      if (config && !config._retried && refreshHandler && (await refreshOnce())) {
        config._retried = true;
        return apiClient(config);
      }
      if (onUnauthorized) onUnauthorized();
    }
    const wrapped = new Error(errorMessage(error));
    wrapped.status = status;
    return Promise.reject(wrapped);
  },
);

export default apiClient;
