/**
 * Infrastructure resource returned by the authentication endpoint.
 *
 * @class SignInResource
 */
export class SignInResource {
    /**
     * @param {Object} [params={}] - Resource payload.
     * @param {string|number} [params.id=0] - Authenticated user identifier.
     * @param {string} [params.username=''] - Authenticated username.
     * @param {string} [params.fullName=''] - Authenticated user full name.
     * @param {string} [params.email=''] - Authenticated user email.
     * @param {string} [params.role=''] - Authenticated user role.
     * @param {number|null} [params.patientId=null] - Linked patient ID (when Patient role).
     * @param {string} [params.token=''] - Bearer JWT token.
     */
    constructor({
        id = 0,
        username = '',
        fullName = '',
        email = '',
        role = '',
        patientId = null,
        token = ''
    } = {}) {
        this.id = id;
        this.username = username;
        this.fullName = fullName;
        this.email = email;
        this.role = role;
        this.patientId = patientId !== undefined && patientId !== null && patientId !== ''
            ? Number(patientId)
            : null;
        this.token = token;
    }
}
