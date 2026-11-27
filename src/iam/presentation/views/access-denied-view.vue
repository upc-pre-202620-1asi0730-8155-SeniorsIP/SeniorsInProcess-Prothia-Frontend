<script setup>
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { useRouter } from "vue-router";
import useIamStore from "../../application/iam.store.js";
import { VALID_ROLES } from "../../domain/roles.js";
import AuthShell from "../components/auth-shell.vue";
import StatusBadge from "../../../shared/presentation/components/status-badge.vue";

const { t } = useI18n();
const router = useRouter();
const iamStore = useIamStore();

const displayName = computed(
  () => iamStore.currentFullName || iamStore.currentUsername || '—'
);

const localizedRole = computed(() => {
  if (iamStore.currentRole && VALID_ROLES.includes(iamStore.currentRole)) {
    return t(`iam.roles.${iamStore.currentRole}`);
  }
  return t('iam.accessDenied.unknownRole');
});

function handleGoHome() {
  router.push(iamStore.homeRouteForRole);
}

function handleSignOut() {
  iamStore.signOut(router);
}
</script>

<template>
  <auth-shell max-width="540px" card-padding="2.5rem">
    <div class="denied-top">
      <div class="denied-icon" aria-hidden="true">
        <i class="pi pi-lock" />
      </div>
      <status-badge tone="danger">{{ t('iam.accessDenied.code') }}</status-badge>
    </div>

    <h1 class="denied-title">{{ t('iam.accessDenied.title') }}</h1>
    <p class="denied-subtitle">{{ t('iam.accessDenied.subtitle') }}</p>
    <p class="denied-description">{{ t('iam.accessDenied.description') }}</p>

    <div class="identity-box">
      <div class="identity-row">
        <span class="identity-label">{{ t('iam.accessDenied.signedInAs') }}</span>
        <strong class="identity-value">{{ displayName }}</strong>
      </div>
      <div class="identity-row">
        <span class="identity-label">{{ t('iam.accessDenied.currentRoleLabel') }}</span>
        <status-badge tone="neutral">{{ localizedRole }}</status-badge>
      </div>
    </div>

    <div class="denied-actions">
      <pv-button
          type="button"
          class="cta"
          icon="pi pi-home"
          :label="t('iam.accessDenied.goHome')"
          @click="handleGoHome"
      />
      <pv-button
          type="button"
          class="btn-signout"
          severity="secondary"
          outlined
          icon="pi pi-sign-out"
          :label="t('iam.accessDenied.signOut')"
          @click="handleSignOut"
      />
    </div>
  </auth-shell>
</template>

<style scoped>
.denied-top {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1.15rem;
}

.denied-icon {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: var(--pt-red-bg);
  color: var(--pt-red);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 1.25rem;
}

.denied-title {
  margin: 0;
  font-size: 1.6rem;
  font-weight: 800;
  color: var(--pt-navy-900);
}

.denied-subtitle {
  margin: 0.4rem 0 0;
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--pt-navy-700);
}

.denied-description {
  margin: 0.75rem 0 1.5rem;
  font-size: 0.875rem;
  color: var(--pt-muted);
  line-height: 1.55;
}

.identity-box {
  background: #f6f8fa;
  border: 1px solid var(--pt-border);
  border-radius: 12px;
  padding: 1rem 1.15rem;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  margin-bottom: 1.5rem;
}

.identity-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.identity-label {
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--pt-muted);
}

.identity-value {
  font-size: 0.875rem;
  color: var(--pt-ink);
}

.denied-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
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
  border-radius: 10px;
}

.btn-signout {
  border-radius: 10px;
  font-weight: 600;
}

@media (max-width: 520px) {
  .denied-actions {
    flex-direction: column;
  }
  .cta,
  .btn-signout {
    width: 100%;
  }
}
</style>
