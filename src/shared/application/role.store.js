import { defineStore } from "pinia";
import { computed, ref } from "vue";
import useIamStore from "../../iam/application/iam.store.js";
import { ROLES } from "../../iam/domain/roles.js";

/**
 * Legacy compatibility bridge for Role Store.
 * Delegates active role state to authenticated `useIamStore()` without
 * defaulting unauthenticated users or persisting unauthenticated `prothia_role`.
 */
export const useRoleStore = defineStore('role', () => {
    const iamStore = useIamStore();
    const showRegisterDialog = ref(false);

    const currentRole = computed(() => {
        switch (iamStore.currentRole) {
            case ROLES.CLINICAL_PROFESSIONAL:
                return 'therapist';
            case ROLES.TECHNICIAN:
                return 'technician';
            case ROLES.PATIENT:
                return 'patient';
            default:
                return null;
        }
    });

    /**
     * @deprecated Role switching is governed exclusively by JWT authentication via `useIamStore`.
     */
    function setRole() {
        // Intentionally a no-op to prevent unauthenticated client-side role elevation.
    }

    function openRegisterDialog() {
        showRegisterDialog.value = true;
    }

    function closeRegisterDialog() {
        showRegisterDialog.value = false;
    }

    function reset() {
        showRegisterDialog.value = false;
    }

    return {
        currentRole,
        showRegisterDialog,
        setRole,
        openRegisterDialog,
        closeRegisterDialog,
        reset
    };
});

export default useRoleStore;
