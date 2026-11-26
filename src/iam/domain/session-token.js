import { ROLES, VALID_ROLES } from "./roles.js";

export const TOKEN_STORAGE_KEY = 'prothia_token';
export const LEGACY_TOKEN_KEY = 'token';
export const USER_STORAGE_KEY = 'prothia_user';
export const LEGACY_ROLE_KEY = 'prothia_role';

const DOTNET_ROLE_CLAIM = 'http://schemas.microsoft.com/ws/2008/06/identity/claims/role';
const XMLSOAP_ROLE_CLAIM = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/role';
const DOTNET_NAMEID_CLAIM = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier';
const DOTNET_NAME_CLAIM = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name';
const DOTNET_EMAIL_CLAIM = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress';

/**
 * Decodes a base64url-encoded JWT payload segment into a JSON object.
 *
 * @param {string} token - Raw JWT string.
 * @returns {Object|null} Decoded payload object, or null if malformed.
 */
export function decodeJwtPayload(token) {
    if (!token || typeof token !== 'string') return null;
    const parts = token.split('.');
    if (parts.length !== 3 || !parts[1]) return null;

    try {
        const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
        const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
        const binary = atob(padded);
        const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
        const json = typeof TextDecoder !== 'undefined'
            ? new TextDecoder('utf-8').decode(bytes)
            : decodeURIComponent(escape(binary));
        const parsed = JSON.parse(json);
        return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
        return null;
    }
}

/**
 * Checks whether a JWT token is malformed, missing `exp`, or expired.
 *
 * @param {string|null|undefined} token - Raw JWT string.
 * @param {number} [nowSeconds] - Current UNIX timestamp in seconds.
 * @returns {boolean} True when expired or invalid.
 */
export function isTokenExpired(token, nowSeconds = Math.floor(Date.now() / 1000)) {
    const payload = decodeJwtPayload(token);
    if (!payload) return true;
    const exp = Number(payload.exp);
    if (!Number.isFinite(exp)) return true;
    return exp <= nowSeconds;
}

/**
 * Extracts a canonical Prothia role from decoded JWT claims.
 *
 * @param {Object|null|undefined} payload - Decoded JWT payload.
 * @returns {string|null} Canonical role if valid; otherwise null.
 */
export function extractRoleFromClaims(payload) {
    if (!payload || typeof payload !== 'object') return null;
    const candidate =
        payload.role ??
        payload[DOTNET_ROLE_CLAIM] ??
        payload[XMLSOAP_ROLE_CLAIM] ??
        null;

    if (Array.isArray(candidate)) {
        return candidate.find((r) => VALID_ROLES.includes(r)) ?? null;
    }
    return typeof candidate === 'string' && VALID_ROLES.includes(candidate) ? candidate : null;
}

/**
 * Extracts a positive numeric patientId from decoded JWT claims if present.
 *
 * @param {Object|null|undefined} payload - Decoded JWT payload.
 * @returns {number|null} Patient ID or null.
 */
export function extractPatientIdFromClaims(payload) {
    if (!payload || typeof payload !== 'object') return null;
    const raw = payload.patientId ?? payload.patient_id ?? null;
    if (raw === null || raw === undefined || raw === '') return null;
    const numeric = Number(raw);
    return Number.isFinite(numeric) && numeric > 0 ? numeric : null;
}

/**
 * Extracts normalized user attributes from a JWT token.
 *
 * @param {string} token - Raw JWT string.
 * @returns {Object|null} Normalized claim summary or null if token payload is invalid.
 */
export function extractUserClaims(token) {
    const payload = decodeJwtPayload(token);
    if (!payload) return null;

    const rawId = payload.sub ?? payload[DOTNET_NAMEID_CLAIM] ?? payload.id ?? null;
    const numericId = rawId !== null && rawId !== undefined && rawId !== '' && !Number.isNaN(Number(rawId))
        ? Number(rawId)
        : rawId;

    const username = payload.unique_name ?? payload[DOTNET_NAME_CLAIM] ?? payload.username ?? payload.name ?? '';
    const fullName = payload.fullName ?? payload.full_name ?? '';
    const email = payload.email ?? payload[DOTNET_EMAIL_CLAIM] ?? '';
    const role = extractRoleFromClaims(payload);
    const patientId = extractPatientIdFromClaims(payload);

    return {
        id: numericId ?? 0,
        username: String(username || ''),
        fullName: String(fullName || ''),
        email: String(email || ''),
        role,
        patientId
    };
}

/**
 * Persists the authenticated JWT token and normalized user metadata to localStorage.
 *
 * @param {string} token - Valid JWT string.
 * @param {Object} user - Normalized user object.
 */
export function saveStoredSession(token, user) {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    localStorage.setItem(LEGACY_TOKEN_KEY, token);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify({
        id: user.id ?? 0,
        username: user.username ?? '',
        fullName: user.fullName ?? '',
        email: user.email ?? '',
        role: user.role ?? null,
        patientId: user.patientId ?? null
    }));
    localStorage.removeItem(LEGACY_ROLE_KEY);
}

/**
 * Removes all persisted IAM and legacy role artifacts from localStorage.
 */
export function clearStoredSession() {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(LEGACY_TOKEN_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    localStorage.removeItem(LEGACY_ROLE_KEY);
}

/**
 * Reads and validates the stored session from localStorage.
 * Automatically purges expired, malformed, or invalid-role sessions.
 *
 * @returns {{ token: string, user: Object }|null} Valid session or null.
 */
export function getValidStoredSession() {
    if (typeof localStorage === 'undefined') return null;

    const token = localStorage.getItem(TOKEN_STORAGE_KEY) || localStorage.getItem(LEGACY_TOKEN_KEY);
    if (!token || isTokenExpired(token)) {
        clearStoredSession();
        return null;
    }

    const claims = extractUserClaims(token);
    if (!claims) {
        clearStoredSession();
        return null;
    }

    let storedUser = {};
    const rawUser = localStorage.getItem(USER_STORAGE_KEY);
    if (rawUser) {
        try {
            const parsed = JSON.parse(rawUser);
            if (parsed && typeof parsed === 'object') {
                storedUser = parsed;
            }
        } catch {
            storedUser = {};
        }
    }

    const resolvedRole = VALID_ROLES.includes(claims.role) ? claims.role : null;
    if (!resolvedRole) {
        clearStoredSession();
        return null;
    }

    const resolvedPatientId = resolvedRole === ROLES.PATIENT
        ? (claims.patientId ?? null)
        : null;

    const user = {
        id: storedUser.id || claims.id || 0,
        username: storedUser.username || claims.username || '',
        fullName: storedUser.fullName || claims.fullName || '',
        email: storedUser.email || claims.email || '',
        role: resolvedRole,
        patientId: resolvedPatientId
    };

    return { token, user };
}
