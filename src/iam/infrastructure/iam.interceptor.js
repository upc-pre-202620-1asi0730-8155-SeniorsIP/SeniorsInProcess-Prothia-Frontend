import { clearStoredSession, getValidStoredSession } from "../domain/session-token.js";
import { normalizeHttpError } from "./problem-details.js";

const CREDENTIAL_AUTH_PATHS = ['/authentication/sign-in', '/authentication/sign-up', '/tokens'];

let authHandlers = {
    onUnauthorized: null,
    onForbidden: null
};

/**
 * Registers application-level callbacks for 401/403 HTTP responses.
 * Wired in `main.js` to avoid circular imports between `BaseApi`, `iam.store`, and `router`.
 *
 * @param {Object} [handlers={}]
 * @param {Function|null} [handlers.onUnauthorized] - Invoked on 401 responses outside auth credential endpoints.
 * @param {Function|null} [handlers.onForbidden] - Invoked on 403 responses outside `/authentication/*` endpoints.
 */
export function configureHttpAuthHandlers({ onUnauthorized = null, onForbidden = null } = {}) {
    authHandlers = { onUnauthorized, onForbidden };
}

/**
 * Resets registered HTTP auth handlers (primarily for unit test isolation).
 */
export function resetHttpAuthHandlers() {
    authHandlers = { onUnauthorized: null, onForbidden: null };
}

/**
 * Adds the IAM Bearer token to outbound requests when a valid, non-expired session exists.
 * Uses zero-dependency `session-token.js` directly to avoid circular imports with Pinia stores.
 *
 * @param {import('axios').InternalAxiosRequestConfig} config - Axios request configuration.
 * @returns {import('axios').InternalAxiosRequestConfig} Updated request configuration.
 */
export const iamInterceptor = (config) => {
    const session = getValidStoredSession();
    if (session?.token) {
        config.headers = config.headers ?? {};
        if (typeof config.headers.set === 'function') {
            config.headers.set('Authorization', `Bearer ${session.token}`);
        } else {
            config.headers.Authorization = `Bearer ${session.token}`;
        }
    }
    return config;
};

/**
 * Normalizes RFC 9457 ProblemDetails on failed responses and triggers registered 401/403 handlers
 * without silently swallowing errors.
 *
 * @param {any} error - Axios error object.
 * @returns {Promise<never>} Rejected promise with normalized error.
 */
export const iamResponseErrorInterceptor = (error) => {
    const normalized = normalizeHttpError(error);
    const status = normalized.problemDetails?.status;
    const url = String(error?.config?.url || '');

    const isCredentialAuthCall = CREDENTIAL_AUTH_PATHS.some((path) => url.includes(path));
    const isAnyAuthEndpoint = url.includes('/authentication/') || url.includes('/tokens');

    if (status === 401 && !isCredentialAuthCall) {
        clearStoredSession();
        if (typeof authHandlers.onUnauthorized === 'function') {
            authHandlers.onUnauthorized(normalized);
        }
    } else if (status === 403 && !isAnyAuthEndpoint) {
        if (typeof authHandlers.onForbidden === 'function') {
            authHandlers.onForbidden(normalized);
        }
    }

    return Promise.reject(normalized);
};
