/**
 * IAM user aggregate root representation used by the client domain model.
 *
 * @class User
 */
export class User {
    /**
     * @param {Object} [params={}] - Entity attributes.
     * @param {string|number} [params.id=0] - Unique user identifier.
     * @param {string} [params.username=''] - Public username.
     * @param {string} [params.fullName=''] - Display full name.
     * @param {string} [params.email=''] - Contact email address.
     * @param {string} [params.role=''] - Canonical IAM role ('ClinicalProfessional' | 'Patient' | 'Technician').
     * @param {number|null} [params.patientId=null] - Linked clinical patient record ID (when role is Patient).
     * @param {boolean} [params.isActive=true] - Whether the account is active.
     * @param {string|null} [params.createdAt=null] - ISO creation timestamp.
     */
    constructor({
        id = 0,
        username = '',
        fullName = '',
        email = '',
        role = '',
        patientId = null,
        isActive = true,
        createdAt = null
    } = {}) {
        this.id = id;
        this.username = username;
        this.fullName = fullName;
        this.email = email;
        this.role = role;
        this.patientId = patientId !== undefined && patientId !== null && patientId !== ''
            ? Number(patientId)
            : null;
        this.isActive = Boolean(isActive);
        this.createdAt = createdAt ?? null;
    }
}
