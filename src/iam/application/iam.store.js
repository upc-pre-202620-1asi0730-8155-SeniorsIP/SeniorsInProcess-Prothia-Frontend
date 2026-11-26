import { defineStore, getActivePinia } from "pinia";
import { computed, ref } from "vue";
import { IamApi } from "../infrastructure/iam-api.js";
import { SignInAssembler } from "../infrastructure/sign-in.assembler.js";
import { SignUpAssembler } from "../infrastructure/sign-up.assembler.js";
import { UserAssembler } from "../infrastructure/user.assembler.js";
import { SignInCommand } from "../domain/sign-in.command.js";
import { SignUpCommand } from "../domain/sign-up.command.js";
import { CreateManagedUserCommand } from "../domain/create-managed-user.command.js";
import { User } from "../domain/user.entity.js";
import { ROLES, VALID_ROLES, getHomeRouteForRole } from "../domain/roles.js";
import {
    clearStoredSession,
    extractUserClaims,
    getValidStoredSession,
    isTokenExpired,
    saveStoredSession
} from "../domain/session-token.js";
import { normalizeHttpError } from "../infrastructure/problem-details.js";

const iamApi = new IamApi();

/**
 * Application service store for the IAM bounded context.
 * Coordinates authentication, session persistence/rehydration, RBAC helpers,
 * and clinical management of Patient/Technician accounts.
 *
 * @returns {Object} Store state and actions.
 */
const useIamStore = defineStore('iam', () => {
    /** @type {import('vue').Ref<Array<User>>} */
    const users = ref([]);
    /** @type {import('vue').Ref<Array<Error>>} */
    const errors = ref([]);
    const usersLoaded = ref(false);
    const isSignedIn = ref(false);
    /** @type {import('vue').Ref<User|null>} */
    const currentUser = ref(null);
    /** @type {import('vue').Ref<string|null>} */
    const currentUsername = ref(null);
    /** @type {import('vue').Ref<number|string>} */
    const currentUserId = ref(0);
    const currentFullName = ref('');
    const currentEmail = ref('');
    /** @type {import('vue').Ref<string|null>} */
    const currentRole = ref(null);
    /** @type {import('vue').Ref<number|null>} */
    const currentPatientId = ref(null);
    /** @type {import('vue').Ref<string|null>} */
    const tokenRef = ref(null);

    let navigationHandler = null;

    const currentToken = computed(() => (isSignedIn.value ? tokenRef.value : null));
    const isClinicalProfessional = computed(() => currentRole.value === ROLES.CLINICAL_PROFESSIONAL);
    const isPatient = computed(() => currentRole.value === ROLES.PATIENT);
    const isTechnician = computed(() => currentRole.value === ROLES.TECHNICIAN);
    const homeRouteForRole = computed(() => getHomeRouteForRole(currentRole.value));

    function registerNavigationHandler(handler) {
        navigationHandler = typeof handler === 'function' ? handler : null;
    }

    function applyAuthenticatedState(token, userPayload) {
        const userEntity = new User(userPayload);
        tokenRef.value = token;
        currentUser.value = userEntity;
        currentUserId.value = userEntity.id;
        currentUsername.value = userEntity.username;
        currentFullName.value = userEntity.fullName;
        currentEmail.value = userEntity.email;
        currentRole.value = userEntity.role;
        currentPatientId.value = userEntity.role === ROLES.PATIENT ? userEntity.patientId : null;
        isSignedIn.value = true;
    }

    function resetAuthState() {
        tokenRef.value = null;
        currentUser.value = null;
        currentUserId.value = 0;
        currentUsername.value = null;
        currentFullName.value = '';
        currentEmail.value = '';
        currentRole.value = null;
        currentPatientId.value = null;
        isSignedIn.value = false;
        users.value = [];
        usersLoaded.value = false;
    }

    function resetDomainStoreCaches() {
        const activePinia = getActivePinia();
        if (!activePinia || !activePinia._s) return;
        for (const [storeId, storeInstance] of activePinia._s.entries()) {
            if (storeId === 'iam') continue;
            if (typeof storeInstance.reset === 'function') {
                storeInstance.reset();
            } else if (typeof storeInstance.resetOptions === 'function') {
                storeInstance.resetOptions();
            }
        }
    }

    /**
     * Rehydrates session state from localStorage if a valid, non-expired JWT exists.
     * Automatically clears expired or malformed sessions.
     *
     * @returns {boolean} True if a valid session was restored.
     */
    function initializeSession() {
        const session = getValidStoredSession();
        if (!session) {
            resetAuthState();
            return false;
        }
        applyAuthenticatedState(session.token, session.user);
        return true;
    }

    /**
     * Authenticates a user via POST /authentication/sign-in.
     * Supports both `signIn(username, password, router?)` and `signIn({ username, password }, router?)`.
     *
     * @param {string|SignInCommand|{username: string, password: string}} usernameOrCommand
     * @param {string|import('vue-router').Router} [passwordOrRouter]
     * @param {import('vue-router').Router} [maybeRouter]
     * @returns {Promise<{ ok: true, user: User }>}
     */
    async function signIn(usernameOrCommand, passwordOrRouter, maybeRouter) {
        let command;
        let router = null;

        if (typeof usernameOrCommand === 'string') {
            command = new SignInCommand({
                username: usernameOrCommand,
                password: typeof passwordOrRouter === 'string' ? passwordOrRouter : ''
            });
            router = maybeRouter ?? null;
        } else {
            command = usernameOrCommand instanceof SignInCommand
                ? usernameOrCommand
                : new SignInCommand(usernameOrCommand || {});
            router = passwordOrRouter ?? maybeRouter ?? null;
        }

        try {
            const response = await iamApi.signIn(command);
            const signInResource = SignInAssembler.toResourceFromResponse(response);
            if (!signInResource || !signInResource.token || isTokenExpired(signInResource.token)) {
                throw normalizeHttpError(new Error('Invalid or expired authentication token received.'));
            }

            const claims = extractUserClaims(signInResource.token) || {};
            const resolvedRole = VALID_ROLES.includes(claims.role)
                ? claims.role
                : null;

            if (!resolvedRole) {
                throw normalizeHttpError(new Error('Authenticated user does not carry a valid role.'));
            }

            const resolvedPatientId = resolvedRole === ROLES.PATIENT
                ? (claims.patientId ?? signInResource.patientId ?? null)
                : null;

            const normalizedUser = new User({
                id: signInResource.id || claims.id || 0,
                username: signInResource.username || claims.username || command.username,
                fullName: signInResource.fullName || claims.fullName || '',
                email: signInResource.email || claims.email || '',
                role: resolvedRole,
                patientId: resolvedPatientId
            });

            resetDomainStoreCaches();
            users.value = [];
            usersLoaded.value = false;
            saveStoredSession(signInResource.token, normalizedUser);
            applyAuthenticatedState(signInResource.token, normalizedUser);
            errors.value = [];

            if (router && typeof router.push === 'function') {
                await router.push(getHomeRouteForRole(normalizedUser.role));
            }

            return { ok: true, user: normalizedUser };
        } catch (error) {
            clearStoredSession();
            resetAuthState();
            const normalized = normalizeHttpError(error);
            errors.value.push(normalized);
            throw normalized;
        }
    }

    /**
     * Registers a new ClinicalProfessional account via POST /authentication/sign-up.
     *
     * @param {SignUpCommand|Object} signUpPayload - Registration details (`username`, `password`, `fullName`, `email`).
     * @param {import('vue-router').Router} [router] - Optional router to redirect to `/login`.
     * @returns {Promise<import('../infrastructure/sign-up.resource.js').SignUpResource>}
     */
    async function signUp(signUpPayload, router = null) {
        const command = signUpPayload instanceof SignUpCommand
            ? signUpPayload
            : new SignUpCommand(signUpPayload || {});

        try {
            const response = await iamApi.signUp(command);
            const resource = SignUpAssembler.toResourceFromResponse(response);
            if (!resource) {
                throw normalizeHttpError(new Error('Sign-up failed.'));
            }
            errors.value = [];
            if (router && typeof router.push === 'function') {
                await router.push('/login');
            }
            return resource;
        } catch (error) {
            const normalized = normalizeHttpError(error);
            errors.value.push(normalized);
            throw normalized;
        }
    }

    /**
     * Provisions a Patient or Technician account via POST /users (ClinicalProfessional only).
     *
     * @param {CreateManagedUserCommand|Object} payload - Managed user payload.
     * @returns {Promise<User>} Created user entity.
     */
    async function createManagedAccount(payload) {
        const command = payload instanceof CreateManagedUserCommand
            ? payload
            : new CreateManagedUserCommand(payload || {});

        try {
            const response = await iamApi.createUser(command);
            const created = UserAssembler.toEntityFromResource(response.data);
            const existingIdx = users.value.findIndex((u) => u.id === created.id);
            if (existingIdx >= 0) {
                users.value[existingIdx] = created;
            } else {
                users.value.unshift(created);
            }
            errors.value = [];
            return created;
        } catch (error) {
            const normalized = normalizeHttpError(error);
            errors.value.push(normalized);
            throw normalized;
        }
    }

    /**
     * Fetches user accounts from GET /users (ClinicalProfessional only).
     *
     * @param {string|null} [roleFilter=null] - Optional role filter.
     * @returns {Promise<User[]>} Loaded user entities.
     */
    async function fetchUsers(roleFilter = null) {
        try {
            const response = await iamApi.getUsers(roleFilter);
            users.value = UserAssembler.toEntitiesFromResponse(response);
            usersLoaded.value = true;
            errors.value = [];
            return users.value;
        } catch (error) {
            const normalized = normalizeHttpError(error);
            errors.value.push(normalized);
            throw normalized;
        }
    }

    /**
     * Fetches a single user account detail by ID via GET /users/{id}.
     *
     * @param {number|string} id - User identifier.
     * @returns {Promise<User>} User entity.
     */
    async function fetchUserById(id) {
        try {
            const response = await iamApi.getUserById(id);
            errors.value = [];
            return UserAssembler.toEntityFromResource(response.data);
        } catch (error) {
            const normalized = normalizeHttpError(error);
            errors.value.push(normalized);
            throw normalized;
        }
    }

    /**
     * Fetches the authenticated user's profile via GET /users/me and refreshes local state.
     *
     * @returns {Promise<User>} User entity.
     */
    async function fetchCurrentUser() {
        try {
            const response = await iamApi.getCurrentUser();
            const user = UserAssembler.toEntityFromResource(response.data);
            if (tokenRef.value && VALID_ROLES.includes(user.role)) {
                saveStoredSession(tokenRef.value, user);
                applyAuthenticatedState(tokenRef.value, user);
            }
            errors.value = [];
            return user;
        } catch (error) {
            const normalized = normalizeHttpError(error);
            errors.value.push(normalized);
            throw normalized;
        }
    }

    /**
     * Clears the active IAM session, resets all Pinia domain store caches,
     * and optionally navigates to `/login`.
     *
     * @param {import('vue-router').Router|null} [router=null] - Optional Vue Router instance.
     * @param {{ navigate?: boolean }} [options={ navigate: true }] - Navigation behavior options.
     */
    function signOut(router = null, options = { navigate: true }) {
        clearStoredSession();
        resetAuthState();
        resetDomainStoreCaches();
        errors.value = [];

        const shouldNavigate = options?.navigate !== false;
        if (!shouldNavigate) {
            return;
        }

        if (router && typeof router.push === 'function') {
            if (router.currentRoute?.value?.path !== '/login') {
                router.push('/login');
            }
        } else if (navigationHandler) {
            navigationHandler('/login');
        }
    }

    /**
     * Updates the active/inactive status of a managed Patient or Technician account.
     *
     * @param {number|string} id - User identifier.
     * @param {boolean} isActive - Desired active state.
     * @returns {Promise<User>} Updated User entity.
     */
    async function updateManagedUserStatus(id, isActive) {
        try {
            const response = await iamApi.updateUserStatus(id, isActive);
            const updated = UserAssembler.toEntityFromResource(response.data);
            const idx = users.value.findIndex((entry) => Number(entry.id) === Number(id));
            if (idx !== -1) {
                users.value.splice(idx, 1, updated);
            }
            errors.value = [];
            return updated;
        } catch (error) {
            const normalized = normalizeHttpError(error);
            errors.value.push(normalized);
            throw normalized;
        }
    }

    /**
     * Permanently deletes a managed Patient or Technician account.
     *
     * @param {number|string} id - User identifier.
     * @returns {Promise<void>}
     */
    async function deleteManagedAccount(id) {
        try {
            await iamApi.deleteUser(id);
            users.value = users.value.filter((entry) => Number(entry.id) !== Number(id));
            errors.value = [];
        } catch (error) {
            const normalized = normalizeHttpError(error);
            errors.value.push(normalized);
            throw normalized;
        }
    }

    return {
        users,
        errors,
        usersLoaded,
        isSignedIn,
        currentUser,
        currentUsername,
        currentUserId,
        currentFullName,
        currentEmail,
        currentRole,
        currentPatientId,
        currentToken,
        isClinicalProfessional,
        isPatient,
        isTechnician,
        homeRouteForRole,
        registerNavigationHandler,
        initializeSession,
        signIn,
        signUp,
        createManagedAccount,
        updateManagedUserStatus,
        deleteManagedAccount,
        fetchUsers,
        fetchUserById,
        fetchCurrentUser,
        signOut
    };
});

export { useIamStore };
export default useIamStore;
