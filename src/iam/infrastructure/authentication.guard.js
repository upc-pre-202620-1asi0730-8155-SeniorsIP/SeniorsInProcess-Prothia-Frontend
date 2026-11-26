import useIamStore from "../application/iam.store.js";
import { isTokenExpired } from "../domain/session-token.js";

/**
 * Global Vue Router RBAC navigation guard.
 * Enforces authentication, JWT expiration checks, guest-only redirects,
 * role-based route authorization, and root role-home routing.
 *
 * @param {import('vue-router').RouteLocationNormalized} to - Target route.
 * @param {import('vue-router').RouteLocationNormalized} _from - Source route.
 * @param {Object|null} [storeOverride=null] - Optional store instance for isolated unit testing.
 * @returns {string|boolean} `true` to proceed or redirect path string.
 */
export const authenticationGuard = (to, _from, storeOverride = null) => {
    const store = storeOverride || useIamStore();

    if (!store.isSignedIn) {
        store.initializeSession();
    } else if (isTokenExpired(store.currentToken)) {
        store.signOut(null, { navigate: false });
    }

    if (to.path === '/') {
        return store.isSignedIn ? store.homeRouteForRole : '/login';
    }

    const isGuestOnly = to.matched?.length
        ? to.matched.some((record) => record.meta?.guestOnly === true)
        : to.meta?.guestOnly === true;

    if (isGuestOnly) {
        return store.isSignedIn ? store.homeRouteForRole : true;
    }

    const requiresAuth = to.matched?.length
        ? to.matched.some((record) => record.meta?.requiresAuth === true)
        : Boolean(to.meta?.requiresAuth);

    if (requiresAuth && !store.isSignedIn) {
        return '/login';
    }

    const matchedWithRoles = to.matched?.length
        ? [...to.matched].reverse().find((record) => Array.isArray(record.meta?.roles) && record.meta.roles.length > 0)
        : null;

    const allowedRoles = matchedWithRoles?.meta?.roles ??
        (Array.isArray(to.meta?.roles) && to.meta.roles.length > 0 ? to.meta.roles : null);

    if (allowedRoles && !allowedRoles.includes(store.currentRole)) {
        return '/access-denied';
    }

    return true;
};
