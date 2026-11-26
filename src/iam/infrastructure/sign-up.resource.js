/**
 * Infrastructure resource returned after user registration (UserResource).
 *
 * @class SignUpResource
 */
export class SignUpResource {
    /**
     * @param {Object} [params={}] - Resource payload.
     * @param {string|number|null} [params.id=null] - Created user identifier.
     * @param {string} [params.username=''] - Registered username.
     * @param {string} [params.fullName=''] - Registered full name.
     * @param {string} [params.email=''] - Registered email.
     * @param {string} [params.role=''] - Assigned role ('ClinicalProfessional').
     * @param {number|null} [params.patientId=null] - Linked patient ID (null for ClinicalProfessional).
     * @param {boolean} [params.isActive=true] - Account active flag.
     * @param {string|null} [params.createdAt=null] - Creation timestamp.
     * @param {string} [params.message=''] - Optional outcome message.
     */
    constructor({
        id = null,
        username = '',
        fullName = '',
        email = '',
        role = '',
        patientId = null,
        isActive = true,
        createdAt = null,
        message = ''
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
        this.message = message;
    }
}
