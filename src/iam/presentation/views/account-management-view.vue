<script setup>
import { computed, onMounted, reactive, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { useToast } from "primevue/usetoast";
import useIamStore from "../../application/iam.store.js";
import usePatientStore from "../../../patients/application/patient.store.js";
import { ROLES, VALID_ROLES } from "../../domain/roles.js";
import { CreateManagedUserCommand } from "../../domain/create-managed-user.command.js";
import { MANAGED_ACCOUNT_ROLES, validateManagedAccountForm } from "../../domain/validation.js";
import SectionCard from "../../../shared/presentation/components/section-card.vue";
import StatCard from "../../../shared/presentation/components/stat-card.vue";
import StatusBadge from "../../../shared/presentation/components/status-badge.vue";
import AvatarInitials from "../../../shared/presentation/components/avatar-initials.vue";

const { t } = useI18n();
const toast = useToast();
const iamStore = useIamStore();
const patientStore = usePatientStore();

const form = reactive({
  role: ROLES.PATIENT,
  fullName: '',
  email: '',
  username: '',
  password: '',
  patientId: null
});

const showPassword = ref(false);
const creating = ref(false);
const fieldErrors = reactive({});
const createError = ref('');
const createErrorDetails = ref([]);

const loadingUsers = ref(false);
const loadError = ref('');
const searchQuery = ref('');
const selectedRoleFilter = ref('ALL');

const detailDialogVisible = ref(false);
const inspectLoading = ref(false);
const inspectError = ref('');
const selectedUser = ref(null);

const unfilteredSnapshot = ref([]);
const pendingActionUserId = ref(null);
const deleteDialogVisible = ref(false);
const userToDelete = ref(null);
const deleting = ref(false);
const deleteError = ref('');

const managedRoleOptions = computed(() =>
  MANAGED_ACCOUNT_ROLES.map((roleValue) => ({
    label: t(`iam.roles.${roleValue}`),
    value: roleValue
  }))
);

const roleFilterOptions = computed(() => [
  { label: t('iam.accounts.filterAll'), value: 'ALL' },
  { label: t('iam.accounts.filterPatient'), value: ROLES.PATIENT },
  { label: t('iam.accounts.filterTechnician'), value: ROLES.TECHNICIAN },
  { label: t('iam.accounts.filterClinical'), value: ROLES.CLINICAL_PROFESSIONAL }
]);

const patientSelectOptions = computed(() => {
  const list = Array.isArray(patientStore.patients) ? patientStore.patients : [];
  return list
    .filter((p) => p && p.id !== null && p.id !== undefined)
    .map((p) => {
      const extra = [p.amputation, p.kLevel].filter(Boolean).join(' - ');
      const label = extra ? `${p.fullName} (${extra})` : (p.fullName || `#${p.id}`);
      return { label, value: Number(p.id) };
    });
});

const hasLoadedPatients = computed(() => patientSelectOptions.value.length > 0);
const hasPatientLoadWarning = computed(
  () => patientStore.patientsLoaded && (!hasLoadedPatients.value || patientStore.errors.length > 0)
);

const statsSource = computed(() =>
  unfilteredSnapshot.value.length > 0 ? unfilteredSnapshot.value : iamStore.users
);

const accountStats = computed(() => {
  const list = statsSource.value;
  return {
    total: list.length,
    patients: list.filter((u) => u.role === ROLES.PATIENT).length,
    technicians: list.filter((u) => u.role === ROLES.TECHNICIAN).length,
    clinical: list.filter((u) => u.role === ROLES.CLINICAL_PROFESSIONAL).length
  };
});

const filteredUsers = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  const list = Array.isArray(iamStore.users) ? iamStore.users : [];
  return list.filter((user) => {
    const matchesRole =
      selectedRoleFilter.value === 'ALL' || user.role === selectedRoleFilter.value;
    if (!matchesRole) return false;
    if (!q) return true;
    return [user.fullName, user.username, user.email].some((field) =>
      String(field || '').toLowerCase().includes(q)
    );
  });
});

watch(
  () => form.role,
  (nextRole) => {
    if (nextRole !== ROLES.PATIENT) {
      form.patientId = null;
      delete fieldErrors.patientId;
    }
  }
);

function clearCreateErrors() {
  for (const key of Object.keys(fieldErrors)) {
    delete fieldErrors[key];
  }
  createError.value = '';
  createErrorDetails.value = [];
}

function extractFieldDetails(problemDetails) {
  const errors = problemDetails?.errors;
  if (!errors || typeof errors !== 'object') return [];
  const list = [];
  for (const value of Object.values(errors)) {
    if (Array.isArray(value)) {
      list.push(...value.map(String));
    } else if (value) {
      list.push(String(value));
    }
  }
  return list.filter(Boolean);
}

function resetForm() {
  form.role = ROLES.PATIENT;
  form.fullName = '';
  form.email = '';
  form.username = '';
  form.password = '';
  form.patientId = null;
  showPassword.value = false;
  clearCreateErrors();
}

function roleBadgeTone(role) {
  switch (role) {
    case ROLES.CLINICAL_PROFESSIONAL:
      return 'success';
    case ROLES.PATIENT:
      return 'warning';
    case ROLES.TECHNICIAN:
      return 'neutral';
    default:
      return 'neutral';
  }
}

function avatarToneForRole(role) {
  switch (role) {
    case ROLES.CLINICAL_PROFESSIONAL:
      return 'navy';
    case ROLES.PATIENT:
      return 'teal';
    case ROLES.TECHNICIAN:
      return 'blue';
    default:
      return 'slate';
  }
}

function formatRoleLabel(role) {
  if (role && VALID_ROLES.includes(role)) {
    return t(`iam.roles.${role}`);
  }
  return role || '—';
}

function formatLinkedPatient(patientId) {
  if (patientId === null || patientId === undefined || patientId === '') {
    return '—';
  }
  const match = patientStore.getPatientById?.(patientId);
  if (match?.fullName) {
    return `${match.fullName} (#${patientId})`;
  }
  return `#${patientId}`;
}

function formatCreatedAt(createdAt) {
  if (!createdAt) return '—';
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return String(createdAt);
  return date.toLocaleString();
}

async function loadUsers(roleFilter = selectedRoleFilter.value) {
  loadingUsers.value = true;
  loadError.value = '';
  try {
    const queryRole = roleFilter && roleFilter !== 'ALL' ? roleFilter : null;
    const loaded = await iamStore.fetchUsers(queryRole);
    if (!queryRole) {
      unfilteredSnapshot.value = [...loaded];
    }
  } catch (error) {
    loadError.value = error?.userMessage || t('iam.accounts.errors.loadFailed');
  } finally {
    loadingUsers.value = false;
  }
}

function onRoleFilterChange(nextRole) {
  selectedRoleFilter.value = nextRole || 'ALL';
  loadUsers(selectedRoleFilter.value);
}

async function handleCreateSubmit() {
  if (creating.value) return;
  clearCreateErrors();
  const validation = validateManagedAccountForm(form);
  if (!validation.valid) {
    Object.assign(fieldErrors, validation.errors);
    return;
  }

  creating.value = true;
  try {
    const command = new CreateManagedUserCommand({
      username: form.username,
      password: form.password,
      fullName: form.fullName,
      email: form.email,
      role: form.role,
      patientId: form.role === ROLES.PATIENT ? form.patientId : null
    });
    const created = await iamStore.createManagedAccount(command);

    if (unfilteredSnapshot.value.length > 0) {
      const idx = unfilteredSnapshot.value.findIndex((u) => u.id === created.id);
      if (idx >= 0) {
        unfilteredSnapshot.value[idx] = created;
      } else {
        unfilteredSnapshot.value.unshift(created);
      }
    }

    toast.add({
      severity: 'success',
      summary: t('iam.accounts.createTitle'),
      detail: t('iam.accounts.success.created', {
        username: created.username,
        role: formatRoleLabel(created.role)
      }),
      life: 4000
    });
    resetForm();
  } catch (error) {
    createError.value = error?.userMessage || t('iam.accounts.errors.createFailed');
    const details = extractFieldDetails(error?.problemDetails);
    createErrorDetails.value = details.filter((d) => d !== createError.value);
  } finally {
    creating.value = false;
  }
}

async function inspectAccount(user) {
  selectedUser.value = null;
  inspectError.value = '';
  inspectLoading.value = true;
  detailDialogVisible.value = true;
  try {
    selectedUser.value = await iamStore.fetchUserById(user.id);
  } catch (error) {
    inspectError.value = error?.userMessage || t('iam.accounts.errors.inspectFailed');
  } finally {
    inspectLoading.value = false;
  }
}

function canManageAccount(user) {
  if (!user) return false;
  if (Number(user.id) === Number(iamStore.currentUserId)) return false;
  return user.role === ROLES.PATIENT || user.role === ROLES.TECHNICIAN;
}

async function toggleUserStatus(user) {
  if (!canManageAccount(user) || pendingActionUserId.value === user.id) return;
  const nextStatus = !user.isActive;
  pendingActionUserId.value = user.id;
  try {
    const updated = await iamStore.updateManagedUserStatus(user.id, nextStatus);
    const snapIdx = unfilteredSnapshot.value.findIndex((u) => Number(u.id) === Number(user.id));
    if (snapIdx !== -1) {
      unfilteredSnapshot.value.splice(snapIdx, 1, updated);
    }
    if (selectedUser.value && Number(selectedUser.value.id) === Number(user.id)) {
      selectedUser.value = updated;
    }
    toast.add({
      severity: 'success',
      summary: t('iam.accounts.statusUpdatedTitle'),
      detail: t(nextStatus ? 'iam.accounts.enabledToast' : 'iam.accounts.disabledToast', {
        name: updated.fullName || updated.username
      }),
      life: 3500
    });
  } catch (error) {
    toast.add({
      severity: 'error',
      summary: t('iam.accounts.errors.statusFailedTitle'),
      detail: error?.userMessage || t('iam.accounts.errors.statusFailed'),
      life: 4500
    });
  } finally {
    pendingActionUserId.value = null;
  }
}

function openDeleteConfirm(user) {
  if (!canManageAccount(user)) return;
  userToDelete.value = user;
  deleteError.value = '';
  deleteDialogVisible.value = true;
}

async function confirmDeleteUser() {
  if (!userToDelete.value || deleting.value) return;
  const target = userToDelete.value;
  deleting.value = true;
  deleteError.value = '';
  try {
    await iamStore.deleteManagedAccount(target.id);
    unfilteredSnapshot.value = unfilteredSnapshot.value.filter(
      (u) => Number(u.id) !== Number(target.id)
    );
    if (selectedUser.value && Number(selectedUser.value.id) === Number(target.id)) {
      detailDialogVisible.value = false;
      selectedUser.value = null;
    }
    deleteDialogVisible.value = false;
    userToDelete.value = null;
    toast.add({
      severity: 'success',
      summary: t('iam.accounts.deletedTitle'),
      detail: t('iam.accounts.deletedToast', {
        name: target.fullName || target.username
      }),
      life: 3500
    });
  } catch (error) {
    deleteError.value = error?.userMessage || t('iam.accounts.errors.deleteFailed');
  } finally {
    deleting.value = false;
  }
}

onMounted(async () => {
  const tasks = [loadUsers('ALL')];
  if (!patientStore.patientsLoaded) {
    tasks.push(patientStore.fetchPatients());
  }
  await Promise.allSettled(tasks);
});
</script>

<template>
  <div class="accounts-page">
    <!-- KPI Strip -->
    <section class="accounts__stats" :aria-label="t('iam.accounts.title')">
      <stat-card
          :label="t('iam.accounts.stats.total')"
          :value="accountStats.total"
          value-tone="navy"
      />
      <stat-card
          :label="t('iam.accounts.stats.patients')"
          :value="accountStats.patients"
          value-tone="teal"
      />
      <stat-card
          :label="t('iam.accounts.stats.technicians')"
          :value="accountStats.technicians"
          value-tone="navy"
      />
      <stat-card
          :label="t('iam.accounts.stats.clinical')"
          :value="accountStats.clinical"
          value-tone="green"
      />
    </section>

    <!-- Create Patient / Technician Account Card -->
    <section-card
        :title="t('iam.accounts.createTitle')"
        :subtitle="t('iam.accounts.subtitle')"
    >
      <div v-if="createError" class="alert-banner alert-banner--danger" role="alert">
        <i class="pi pi-exclamation-circle alert-banner__icon" aria-hidden="true" />
        <div class="alert-banner__body">
          <p class="alert-banner__title">{{ createError }}</p>
          <ul v-if="createErrorDetails.length" class="alert-banner__list">
            <li v-for="(detail, index) in createErrorDetails" :key="index">{{ detail }}</li>
          </ul>
        </div>
      </div>

      <form class="form" novalidate @submit.prevent="handleCreateSubmit">
        <div class="field">
          <label for="account-role">{{ t('iam.accounts.roleLabel') }}</label>
          <pv-select
              input-id="account-role"
              v-model="form.role"
              :options="managedRoleOptions"
              option-label="label"
              option-value="value"
              class="w-full"
              :invalid="Boolean(fieldErrors.role)"
          />
          <small v-if="fieldErrors.role" class="field-error">{{ t(fieldErrors.role) }}</small>
        </div>

        <div class="field">
          <label for="account-fullname">{{ t('iam.accounts.fullNameLabel') }}</label>
          <pv-input-text
              id="account-fullname"
              v-model="form.fullName"
              class="w-full"
              :placeholder="t('iam.register.fullNamePlaceholder')"
              :invalid="Boolean(fieldErrors.fullName)"
          />
          <small v-if="fieldErrors.fullName" class="field-error">{{ t(fieldErrors.fullName) }}</small>
        </div>

        <div class="field">
          <label for="account-email">{{ t('iam.accounts.emailLabel') }}</label>
          <pv-input-text
              id="account-email"
              v-model="form.email"
              type="email"
              class="w-full"
              :placeholder="t('iam.register.emailPlaceholder')"
              :invalid="Boolean(fieldErrors.email)"
          />
          <small v-if="fieldErrors.email" class="field-error">{{ t(fieldErrors.email) }}</small>
        </div>

        <div class="field">
          <label for="account-username">{{ t('iam.accounts.usernameLabel') }}</label>
          <pv-input-text
              id="account-username"
              v-model="form.username"
              class="w-full"
              :placeholder="t('iam.register.usernamePlaceholder')"
              :invalid="Boolean(fieldErrors.username)"
          />
          <small v-if="fieldErrors.username" class="field-error">{{ t(fieldErrors.username) }}</small>
        </div>

        <div class="field span-2">
          <label for="account-password">{{ t('iam.accounts.passwordLabel') }}</label>
          <div class="password-field">
            <pv-input-text
                id="account-password"
                v-model="form.password"
                :type="showPassword ? 'text' : 'password'"
                class="w-full password-field__input"
                autocomplete="new-password"
                :placeholder="t('iam.accounts.passwordHint')"
                :invalid="Boolean(fieldErrors.password)"
            />
            <button
                type="button"
                class="password-toggle"
                :aria-label="showPassword ? t('iam.accounts.hidePassword') : t('iam.accounts.showPassword')"
                :aria-pressed="showPassword"
                @click="showPassword = !showPassword"
            >
              <i :class="['pi', showPassword ? 'pi-eye-slash' : 'pi-eye']" aria-hidden="true" />
            </button>
          </div>
          <small class="field-hint">{{ t('iam.accounts.passwordHint') }}</small>
          <small v-if="fieldErrors.password" class="field-error">{{ t(fieldErrors.password) }}</small>
        </div>

        <div v-if="form.role === ROLES.PATIENT" class="field span-2">
          <label :for="hasLoadedPatients ? 'account-patient' : 'account-patient-manual'">
            {{ hasLoadedPatients ? t('iam.accounts.patientLinkLabel') : t('iam.accounts.patientLinkManualLabel') }}
          </label>
          <pv-select
              v-if="hasLoadedPatients"
              input-id="account-patient"
              v-model="form.patientId"
              :options="patientSelectOptions"
              option-label="label"
              option-value="value"
              show-clear
              filter
              class="w-full"
              :placeholder="t('iam.accounts.patientLinkPlaceholder')"
              :invalid="Boolean(fieldErrors.patientId)"
          />
          <template v-else>
            <pv-input-number
                input-id="account-patient-manual"
                v-model="form.patientId"
                :min="1"
                :use-grouping="false"
                fluid
                :placeholder="t('iam.accounts.patientLinkManualPlaceholder')"
                :invalid="Boolean(fieldErrors.patientId)"
            />
            <small v-if="hasPatientLoadWarning" class="field-hint">
              {{ t('iam.accounts.patientLoadWarning') }}
            </small>
          </template>
          <small v-if="fieldErrors.patientId" class="field-error">{{ t(fieldErrors.patientId) }}</small>
        </div>

        <div class="form__actions span-2">
          <pv-button
              type="submit"
              class="cta"
              icon="pi pi-user-plus"
              :label="creating ? t('iam.accounts.creating') : t('iam.accounts.submitCreate')"
              :loading="creating"
              :disabled="creating"
          />
        </div>
      </form>
    </section-card>

    <!-- Registered Accounts Directory -->
    <section-card :title="t('iam.accounts.listTitle')" flush>
      <template #action>
        <pv-button
            type="button"
            text
            size="small"
            icon="pi pi-refresh"
            :label="t('iam.accounts.refresh')"
            :loading="loadingUsers"
            @click="loadUsers(selectedRoleFilter)"
        />
      </template>

      <div class="directory-toolbar">
        <pv-icon-field class="directory-toolbar__search">
          <pv-input-icon class="pi pi-search" />
          <pv-input-text
              v-model="searchQuery"
              class="w-full"
              :placeholder="t('iam.accounts.searchPlaceholder')"
              :aria-label="t('iam.accounts.searchPlaceholder')"
          />
        </pv-icon-field>

        <pv-select
            :model-value="selectedRoleFilter"
            :options="roleFilterOptions"
            option-label="label"
            option-value="value"
            class="directory-toolbar__filter"
            :aria-label="t('iam.accounts.columns.role')"
            @update:model-value="onRoleFilterChange"
        />
      </div>

      <div v-if="loadError" class="directory-error">
        <div class="alert-banner alert-banner--danger" role="alert">
          <i class="pi pi-exclamation-circle alert-banner__icon" aria-hidden="true" />
          <div class="alert-banner__body">
            <p class="alert-banner__title">{{ loadError }}</p>
          </div>
          <pv-button
              type="button"
              size="small"
              severity="secondary"
              outlined
              :label="t('iam.accounts.refresh')"
              @click="loadUsers(selectedRoleFilter)"
          />
        </div>
      </div>

      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>{{ t('iam.accounts.columns.name') }}</th>
              <th>{{ t('iam.accounts.columns.email') }}</th>
              <th>{{ t('iam.accounts.columns.role') }}</th>
              <th>{{ t('iam.accounts.columns.patientId') }}</th>
              <th class="center">{{ t('iam.accounts.columns.status') }}</th>
              <th class="right">{{ t('iam.accounts.columns.actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="user in filteredUsers" :key="user.id">
              <td>
                <div class="user-cell">
                  <avatar-initials
                      :name="user.fullName || user.username || '?'"
                      :tone="avatarToneForRole(user.role)"
                  />
                  <div>
                    <strong class="user-cell__name">{{ user.fullName || user.username }}</strong>
                    <span class="user-cell__meta">@{{ user.username }}</span>
                  </div>
                </div>
              </td>
              <td>{{ user.email || '—' }}</td>
              <td>
                <status-badge :tone="roleBadgeTone(user.role)">
                  {{ formatRoleLabel(user.role) }}
                </status-badge>
              </td>
              <td>{{ formatLinkedPatient(user.patientId) }}</td>
              <td class="center">
                <status-badge :tone="user.isActive ? 'success' : 'neutral'">
                  {{ user.isActive ? t('iam.accounts.statusActive') : t('iam.accounts.statusInactive') }}
                </status-badge>
              </td>
              <td class="right">
                <div class="row-actions">
                  <pv-button
                      type="button"
                      text
                      size="small"
                      class="inspect-btn"
                      icon="pi pi-eye"
                      :label="t('iam.accounts.inspectAction')"
                      @click="inspectAccount(user)"
                  />
                  <pv-button
                      v-if="canManageAccount(user)"
                      type="button"
                      text
                      size="small"
                      :severity="user.isActive ? 'warning' : 'success'"
                      :icon="user.isActive ? 'pi pi-ban' : 'pi pi-check-circle'"
                      :label="user.isActive ? t('iam.accounts.disableAction') : t('iam.accounts.enableAction')"
                      :loading="pendingActionUserId === user.id"
                      :disabled="pendingActionUserId === user.id"
                      @click="toggleUserStatus(user)"
                  />
                  <pv-button
                      v-if="canManageAccount(user)"
                      type="button"
                      text
                      size="small"
                      severity="danger"
                      icon="pi pi-trash"
                      :label="t('iam.accounts.deleteAction')"
                      :disabled="pendingActionUserId === user.id"
                      @click="openDeleteConfirm(user)"
                  />
                </div>
              </td>
            </tr>
            <tr v-if="!loadingUsers && !filteredUsers.length">
              <td colspan="6" class="empty">{{ t('iam.accounts.empty') }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section-card>

    <!-- Account Detail Dialog -->
    <pv-dialog
        v-model:visible="detailDialogVisible"
        modal
        :header="t('iam.accounts.detailTitle')"
        :style="{ width: '500px', maxWidth: '95vw' }"
    >
      <div v-if="inspectLoading" class="detail-loading">
        <pv-progress-bar mode="indeterminate" style="height: 6px" />
      </div>

      <div v-else-if="inspectError" class="alert-banner alert-banner--danger" role="alert">
        <i class="pi pi-exclamation-circle alert-banner__icon" aria-hidden="true" />
        <p class="alert-banner__title">{{ inspectError }}</p>
      </div>

      <div v-else-if="selectedUser" class="detail-body">
        <div class="detail-header">
          <avatar-initials
              :name="selectedUser.fullName || selectedUser.username || '?'"
              :tone="avatarToneForRole(selectedUser.role)"
              :size="44"
          />
          <div>
            <h3 class="detail-name">{{ selectedUser.fullName }}</h3>
            <p class="detail-username">@{{ selectedUser.username }}</p>
          </div>
          <status-badge :tone="selectedUser.isActive ? 'success' : 'neutral'" class="detail-status">
            {{ selectedUser.isActive ? t('iam.accounts.statusActive') : t('iam.accounts.statusInactive') }}
          </status-badge>
        </div>

        <dl class="detail-grid">
          <div class="detail-item">
            <dt>{{ t('iam.accounts.accountIdLabel') }}</dt>
            <dd>#{{ selectedUser.id }}</dd>
          </div>
          <div class="detail-item">
            <dt>{{ t('iam.accounts.columns.role') }}</dt>
            <dd>{{ formatRoleLabel(selectedUser.role) }}</dd>
          </div>
          <div class="detail-item">
            <dt>{{ t('iam.accounts.columns.email') }}</dt>
            <dd>{{ selectedUser.email || '—' }}</dd>
          </div>
          <div class="detail-item">
            <dt>{{ t('iam.accounts.columns.patientId') }}</dt>
            <dd>
              {{ selectedUser.patientId != null ? formatLinkedPatient(selectedUser.patientId) : t('iam.accounts.noPatientLinked') }}
            </dd>
          </div>
          <div class="detail-item detail-item--full">
            <dt>{{ t('iam.accounts.createdAtLabel') }}</dt>
            <dd>{{ formatCreatedAt(selectedUser.createdAt) }}</dd>
          </div>
        </dl>
      </div>

      <template #footer>
        <pv-button
            type="button"
            severity="secondary"
            text
            :label="t('iam.accounts.closeDetail')"
            @click="detailDialogVisible = false"
        />
      </template>
    </pv-dialog>

    <!-- Confirm Delete Dialog -->
    <pv-dialog
        v-model:visible="deleteDialogVisible"
        modal
        :header="t('iam.accounts.deleteDialogTitle')"
        :style="{ width: '28rem' }"
    >
      <div v-if="userToDelete" class="delete-confirm-body">
        <p class="delete-confirm-text">
          {{ t('iam.accounts.deleteConfirmMessage', { name: userToDelete.fullName || userToDelete.username, username: userToDelete.username }) }}
        </p>
        <div v-if="deleteError" class="alert-banner alert-banner--danger" role="alert">
          <i class="pi pi-exclamation-circle alert-banner__icon" aria-hidden="true" />
          <div class="alert-banner__body">
            <p class="alert-banner__title">{{ deleteError }}</p>
          </div>
        </div>
      </div>

      <template #footer>
        <pv-button
            type="button"
            severity="secondary"
            text
            :label="t('iam.accounts.cancelAction')"
            :disabled="deleting"
            @click="deleteDialogVisible = false"
        />
        <pv-button
            type="button"
            severity="danger"
            icon="pi pi-trash"
            :label="t('iam.accounts.confirmDeleteAction')"
            :loading="deleting"
            @click="confirmDeleteUser"
        />
      </template>
    </pv-dialog>
  </div>
</template>

<style scoped>
.accounts-page {
  max-width: 1180px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.accounts__stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1.25rem;
}

.alert-banner {
  display: flex;
  align-items: flex-start;
  gap: 0.7rem;
  padding: 0.85rem 1rem;
  margin-bottom: 1.15rem;
  border-radius: 10px;
  font-size: 0.8125rem;
}

.alert-banner--danger {
  background: var(--pt-red-bg);
  border: 1px solid #f3c4cb;
  color: var(--pt-red);
}

.alert-banner__icon {
  margin-top: 0.15rem;
  flex-shrink: 0;
}

.alert-banner__body {
  flex: 1;
  min-width: 0;
}

.alert-banner__title {
  margin: 0;
  font-weight: 600;
}

.alert-banner__list {
  margin: 0.35rem 0 0;
  padding-left: 1.1rem;
}

.form {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.1rem 1.25rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.field label {
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--pt-muted);
}

.span-2 {
  grid-column: span 2;
}

.password-field {
  position: relative;
  display: flex;
  align-items: center;
}

.password-field__input {
  padding-right: 2.5rem;
}

.password-toggle {
  position: absolute;
  right: 0.6rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--pt-muted);
  cursor: pointer;
}

.password-toggle:hover {
  color: var(--pt-navy-700);
  background: rgba(10, 31, 51, 0.05);
}

.field-hint {
  font-size: 0.72rem;
  color: var(--pt-muted);
}

.field-error {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--pt-red);
}

.form__actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-top: 0.25rem;
}

.cta {
  --p-button-primary-background: var(--pt-teal);
  --p-button-primary-border-color: var(--pt-teal);
  --p-button-primary-hover-background: var(--pt-teal-strong);
  --p-button-primary-hover-border-color: var(--pt-teal-strong);
  --p-button-primary-active-background: var(--pt-teal-strong);
  --p-button-primary-active-border-color: var(--pt-teal-strong);
  --p-button-primary-color: #ffffff;
  --p-button-primary-hover-color: #ffffff;
  font-weight: 700;
  border-radius: 8px;
}

.directory-toolbar {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 230px;
  gap: 0.9rem;
  padding: 0 2rem 1rem;
  align-items: center;
}

.directory-error {
  padding: 0 2rem;
}

.table-wrap {
  overflow-x: auto;
}

.table {
  width: 100%;
  min-width: 780px;
  border-collapse: collapse;
  font-size: 0.8125rem;
}

.table th {
  padding: 0.9rem 1rem;
  background: #f4f6f8;
  text-align: left;
  font-size: 0.75rem;
  font-weight: 700;
  color: #4a5a6a;
}

.table td {
  padding: 0.95rem 1rem;
  border-bottom: 1px solid var(--pt-border);
  vertical-align: middle;
}

.table tbody tr:last-child td {
  border-bottom: none;
}

.table th:first-child,
.table td:first-child {
  padding-left: 2rem;
}

.table th:last-child,
.table td:last-child {
  padding-right: 2rem;
}

.center {
  text-align: center !important;
}

.right {
  text-align: right !important;
}

.user-cell {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.user-cell__name {
  display: block;
  font-size: 0.875rem;
  color: var(--pt-ink);
}

.user-cell__meta {
  display: block;
  font-size: 0.75rem;
  color: var(--pt-muted);
}

.inspect-btn {
  color: var(--pt-teal-strong);
  font-weight: 700;
}

.empty {
  padding: 2rem !important;
  text-align: center;
  color: var(--pt-muted);
}

.detail-loading {
  padding: 1rem 0;
}

.detail-body {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.detail-header {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.85rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid var(--pt-border);
}

.detail-name {
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  color: var(--pt-navy-900);
}

.detail-username {
  margin: 0.15rem 0 0;
  font-size: 0.8125rem;
  color: var(--pt-muted);
}

.detail-status {
  margin-left: auto;
}

.detail-grid {
  margin: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.85rem 1rem;
}

.detail-item {
  background: #f6f8fa;
  border: 1px solid var(--pt-border);
  border-radius: 10px;
  padding: 0.7rem 0.9rem;
}

.detail-item--full {
  grid-column: span 2;
}

.detail-item dt {
  font-size: 0.6875rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--pt-muted);
}

.detail-item dd {
  margin: 0.25rem 0 0;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--pt-ink);
  word-break: break-word;
}

@media (max-width: 1100px) {
  .accounts__stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .form {
    grid-template-columns: minmax(0, 1fr);
  }
  .span-2 {
    grid-column: auto;
  }
  .directory-toolbar {
    grid-template-columns: minmax(0, 1fr);
    padding: 0 1rem 1rem;
  }
  .directory-error {
    padding: 0 1rem;
  }
  .table th:first-child,
  .table td:first-child {
    padding-left: 1rem;
  }
  .table th:last-child,
  .table td:last-child {
    padding-right: 1rem;
  }
  .detail-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .detail-item--full {
    grid-column: auto;
  }
}

@media (max-width: 520px) {
  .accounts__stats {
    grid-template-columns: minmax(0, 1fr);
  }
}

.row-actions {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.25rem;
  flex-wrap: wrap;
}

.delete-confirm-body {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.delete-confirm-text {
  margin: 0;
  color: #334155;
  font-size: 0.92rem;
  line-height: 1.5;
}
</style>
