import { ROLES } from "./roles.js";

/**
 * Command used by authenticated ClinicalProfessional users to provision
 * Patient or Technician accounts via POST /api/v1/users.
 *
 * @class CreateManagedUserCommand
 */
export class CreateManagedUserCommand {
    /**
     * @param {Object} [params={}] - Command attributes.
     * @param {string} [params.username=''] - Desired username.
     * @param {string} [params.password=''] - Initial password.
     * @param {string} [params.fullName=''] - Account holder full name.
     * @param {string} [params.email=''] - Account holder email.
     * @param {string} [params.role=''] - Target role ('Patient' | 'Technician').
     * @param {number|string|null} [params.patientId=null] - Optional linked clinical patient ID (Patient role only).
     */
    constructor({ username = '', password = '', fullName = '', email = '', role = '', patientId = null } = {}) {
        this.username = String(username ?? '').trim();
        this.password = String(password ?? '');
        this.fullName = String(fullName ?? '').trim();
        this.email = String(email ?? '').trim();
        this.role = String(role ?? '').trim();
        const rawPatientId = patientId !== null && patientId !== undefined ? String(patientId).trim() : '';
        this.patientId = this.role === ROLES.PATIENT && rawPatientId !== ''
            ? Number(rawPatientId)
            : null;
    }
}
