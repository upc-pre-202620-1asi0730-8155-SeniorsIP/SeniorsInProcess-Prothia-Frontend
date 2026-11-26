import { BaseEndpoint } from "../../shared/infrastructure/base-endpoint.js";
import { BaseApi } from "../../shared/infrastructure/base-api.js";

const iamApiUrl          = import.meta.env.VITE_IAM_API_URL || import.meta.env.VITE_PROTHIA_PLATFORM_API_URL_3 || import.meta.env.VITE_PROTHIA_PLATFORM_API_URL;
const signInEndpointPath = import.meta.env.VITE_SIGNIN_ENDPOINT_PATH || "/authentication/sign-in";
const signUpEndpointPath = import.meta.env.VITE_SIGNUP_ENDPOINT_PATH || "/authentication/sign-up";
const usersEndpointPath  = import.meta.env.VITE_USERS_ENDPOINT_PATH || "/users";

/**
 * Infrastructure gateway for IAM bounded-context endpoints.
 *
 * @class IamApi
 * @extends BaseApi
 */
export class IamApi extends BaseApi {
    #signInEndpoint;
    #signUpEndpoint;
    #usersEndpoint;

    /** Creates endpoint clients for sign-in, sign-up, and user management. */
    constructor() {
        super(iamApiUrl);
        this.#signInEndpoint = new BaseEndpoint(this, signInEndpointPath);
        this.#signUpEndpoint = new BaseEndpoint(this, signUpEndpointPath);
        this.#usersEndpoint  = new BaseEndpoint(this, usersEndpointPath);
    }

    /**
     * Sends a sign-in command to the authentication endpoint.
     * @param {import('../domain/sign-in.command.js').SignInCommand|Object} signInRequest - Sign-in payload.
     * @returns {Promise<import('axios').AxiosResponse<Object>>} HTTP response with authentication payload.
     */
    signIn(signInRequest) {
        return this.#signInEndpoint.create(signInRequest);
    }

    /**
     * Sends a public clinical sign-up command to the registration endpoint.
     * @param {import('../domain/sign-up.command.js').SignUpCommand|Object} signUpRequest - Sign-up payload.
     * @returns {Promise<import('axios').AxiosResponse<Object>>} HTTP response with created UserResource.
     */
    signUp(signUpRequest) {
        return this.#signUpEndpoint.create(signUpRequest);
    }

    /**
     * Retrieves user accounts (ClinicalProfessional only), optionally filtered by role.
     * @param {string|null} [roleFilter=null] - Optional role filter ('Patient' | 'Technician' | 'ClinicalProfessional').
     * @returns {Promise<import('axios').AxiosResponse<Array<Object>|Object>>} HTTP response with user resources.
     */
    getUsers(roleFilter = null) {
        if (roleFilter) {
            return this.http.get(usersEndpointPath, { params: { role: roleFilter } });
        }
        return this.#usersEndpoint.getAll();
    }

    /**
     * Retrieves a single user account by identifier (ClinicalProfessional only).
     * @param {number|string} id - User identifier.
     * @returns {Promise<import('axios').AxiosResponse<Object>>} HTTP response with UserResource.
     */
    getUserById(id) {
        return this.#usersEndpoint.getById(id);
    }

    /**
     * Retrieves the currently authenticated user's profile.
     * @returns {Promise<import('axios').AxiosResponse<Object>>} HTTP response with UserResource.
     */
    getCurrentUser() {
        return this.http.get(`${usersEndpointPath}/me`);
    }

    /**
     * Creates a managed Patient or Technician account (ClinicalProfessional only).
     * @param {import('../domain/create-managed-user.command.js').CreateManagedUserCommand|Object} payload - Account creation payload.
     * @returns {Promise<import('axios').AxiosResponse<Object>>} HTTP response with created UserResource.
     */
    createUser(payload) {
        return this.#usersEndpoint.create(payload);
    }

    /**
     * Enables or disables a managed Patient or Technician account (ClinicalProfessional only).
     * @param {number|string} id - Managed user identifier.
     * @param {boolean} isActive - Target active status.
     * @returns {Promise<import('axios').AxiosResponse<Object>>} HTTP response with updated UserResource.
     */
    updateUserStatus(id, isActive) {
        return this.http.patch(`${usersEndpointPath}/${id}/statuses`, { isActive });
    }

    /**
     * Deletes a managed Patient or Technician account (ClinicalProfessional only).
     * @param {number|string} id - Managed user identifier.
     * @returns {Promise<import('axios').AxiosResponse<void>>} HTTP response.
     */
    deleteUser(id) {
        return this.http.delete(`${usersEndpointPath}/${id}`);
    }
}
