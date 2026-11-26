import { ROLES } from "./roles.js";

export const USERNAME_REGEX = /^[a-zA-Z0-9._-]{3,64}$/;
export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,128}$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const FULL_NAME_MIN = 2;
export const FULL_NAME_MAX = 120;
export const EMAIL_MAX = 160;

export const MANAGED_ACCOUNT_ROLES = Object.freeze([
    ROLES.PATIENT,
    ROLES.TECHNICIAN
]);

/**
 * Validates sign-in form fields.
 *
 * @param {{ username?: string, password?: string }} [payload={}]
 * @returns {{ valid: boolean, errors: Object<string, string> }}
 */
export function validateLoginForm({ username = '', password = '' } = {}) {
    const errors = {};
    if (!String(username ?? '').trim()) {
        errors.username = 'iam.login.errors.usernameRequired';
    }
    if (!String(password ?? '')) {
        errors.password = 'iam.login.errors.passwordRequired';
    }
    return {
        valid: Object.keys(errors).length === 0,
        errors
    };
}

/**
 * Validates public ClinicalProfessional sign-up form fields against Backend DTO rules.
 *
 * @param {{ username?: string, password?: string, fullName?: string, email?: string }} [payload={}]
 * @returns {{ valid: boolean, errors: Object<string, string> }}
 */
export function validateSignUpForm({ username = '', password = '', fullName = '', email = '' } = {}) {
    const errors = {};
    const trimmedName = String(fullName ?? '').trim();
    const trimmedEmail = String(email ?? '').trim();
    const trimmedUsername = String(username ?? '').trim();
    const rawPassword = String(password ?? '');

    if (!trimmedName) {
        errors.fullName = 'iam.register.errors.required';
    } else if (trimmedName.length < FULL_NAME_MIN || trimmedName.length > FULL_NAME_MAX) {
        errors.fullName = 'iam.register.errors.fullNameLength';
    }

    if (!trimmedEmail) {
        errors.email = 'iam.register.errors.required';
    } else if (trimmedEmail.length > EMAIL_MAX || !EMAIL_REGEX.test(trimmedEmail)) {
        errors.email = 'iam.register.errors.emailInvalid';
    }

    if (!trimmedUsername) {
        errors.username = 'iam.register.errors.required';
    } else if (!USERNAME_REGEX.test(trimmedUsername)) {
        errors.username = 'iam.register.errors.usernameFormat';
    }

    if (!rawPassword) {
        errors.password = 'iam.register.errors.required';
    } else if (!PASSWORD_REGEX.test(rawPassword)) {
        errors.password = 'iam.register.errors.passwordPolicy';
    }

    return {
        valid: Object.keys(errors).length === 0,
        errors
    };
}

/**
 * Validates clinical managed account provisioning fields (Patient or Technician only).
 *
 * @param {{ username?: string, password?: string, fullName?: string, email?: string, role?: string, patientId?: number|string|null }} [payload={}]
 * @returns {{ valid: boolean, errors: Object<string, string> }}
 */
export function validateManagedAccountForm({
    username = '',
    password = '',
    fullName = '',
    email = '',
    role = '',
    patientId = null
} = {}) {
    const errors = {};
    const trimmedRole = String(role ?? '').trim();
    const trimmedName = String(fullName ?? '').trim();
    const trimmedEmail = String(email ?? '').trim();
    const trimmedUsername = String(username ?? '').trim();
    const rawPassword = String(password ?? '');

    if (!MANAGED_ACCOUNT_ROLES.includes(trimmedRole)) {
        errors.role = 'iam.accounts.validation.roleRequired';
    }

    if (!trimmedName) {
        errors.fullName = 'iam.accounts.validation.required';
    } else if (trimmedName.length < FULL_NAME_MIN || trimmedName.length > FULL_NAME_MAX) {
        errors.fullName = 'iam.accounts.validation.fullNameLength';
    }

    if (!trimmedEmail) {
        errors.email = 'iam.accounts.validation.required';
    } else if (trimmedEmail.length > EMAIL_MAX || !EMAIL_REGEX.test(trimmedEmail)) {
        errors.email = 'iam.accounts.validation.emailInvalid';
    }

    if (!trimmedUsername) {
        errors.username = 'iam.accounts.validation.required';
    } else if (!USERNAME_REGEX.test(trimmedUsername)) {
        errors.username = 'iam.accounts.validation.usernameFormat';
    }

    if (!rawPassword) {
        errors.password = 'iam.accounts.validation.required';
    } else if (!PASSWORD_REGEX.test(rawPassword)) {
        errors.password = 'iam.accounts.validation.passwordPolicy';
    }

    const hasPatientId = patientId !== null && patientId !== undefined && String(patientId).trim() !== '';
    if (hasPatientId) {
        if (trimmedRole !== ROLES.PATIENT) {
            errors.patientId = 'iam.accounts.validation.patientIdNotAllowed';
        } else {
            const parsedId = Number(patientId);
            if (!Number.isInteger(parsedId) || parsedId < 1) {
                errors.patientId = 'iam.accounts.validation.patientIdInvalid';
            }
        }
    }

    return {
        valid: Object.keys(errors).length === 0,
        errors
    };
}
