/**
 * Command used by the IAM application layer for public clinical registration.
 * Public sign-up is strictly restricted to ClinicalProfessional accounts (no role selector).
 *
 * @class SignUpCommand
 */
export class SignUpCommand {
    /**
     * @param {Object} [params={}] - Command attributes.
     * @param {string} [params.username=''] - Desired username.
     * @param {string} [params.password=''] - Desired password.
     * @param {string} [params.fullName=''] - Clinical professional full name.
     * @param {string} [params.email=''] - Contact email address.
     */
    constructor({ username = '', password = '', fullName = '', email = '' } = {}) {
        this.username = String(username ?? '').trim();
        this.password = String(password ?? '');
        this.fullName = String(fullName ?? '').trim();
        this.email = String(email ?? '').trim();
    }
}
