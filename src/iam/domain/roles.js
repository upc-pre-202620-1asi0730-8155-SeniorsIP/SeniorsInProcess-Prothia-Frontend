/**
 * Canonical Prothia IAM roles.
 * Strictly 3 roles exist per system specification (no separate Administrator role).
 */
export const ROLES = Object.freeze({
    CLINICAL_PROFESSIONAL: 'ClinicalProfessional',
    PATIENT: 'Patient',
    TECHNICIAN: 'Technician'
});

export const VALID_ROLES = Object.freeze(Object.values(ROLES));

/**
 * Resolves the default home route for an authenticated role.
 *
 * @param {string|null|undefined} role - Canonical IAM role name.
 * @returns {string} Home route path.
 */
export function getHomeRouteForRole(role) {
    switch (role) {
        case ROLES.CLINICAL_PROFESSIONAL:
            return '/home';
        case ROLES.TECHNICIAN:
            return '/technician/dashboard';
        case ROLES.PATIENT:
            return '/patient/my-day';
        default:
            return '/login';
    }
}
