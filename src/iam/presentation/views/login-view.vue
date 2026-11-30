<script setup>
import { computed, reactive, ref } from "vue";
import { useI18n } from "vue-i18n";
import { useRouter } from "vue-router";
import useIamStore from "../../application/iam.store.js";
import { SignInCommand } from "../../domain/sign-in.command.js";
import { validateLoginForm } from "../../domain/validation.js";
import AuthShell from "../components/auth-shell.vue";

const { t } = useI18n();
const router = useRouter();
const iamStore = useIamStore();

const form = reactive({
  username: '',
  password: ''
});

const showPassword = ref(false);
const submitting = ref(false);
const fieldErrors = reactive({});
const serverError = ref('');
const serverFieldDetails = ref([]);

const hasServerError = computed(() => Boolean(serverError.value));

function clearErrors() {
  for (const key of Object.keys(fieldErrors)) {
    delete fieldErrors[key];
  }
  serverError.value = '';
  serverFieldDetails.value = [];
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

async function handleSubmit() {
  if (submitting.value) return;
  clearErrors();
  const validation = validateLoginForm(form);
  if (!validation.valid) {
    Object.assign(fieldErrors, validation.errors);
    return;
  }

  submitting.value = true;
  try {
    const command = new SignInCommand({
      username: form.username.trim(),
      password: form.password
    });
    await iamStore.signIn(command, router);
  } catch (error) {
    const status = error?.status ?? error?.problemDetails?.status ?? null;
    if (error?.userMessage) {
      serverError.value = error.userMessage;
    } else if (status === 401) {
      serverError.value = t('iam.login.errors.invalidCredentials');
    } else {
      serverError.value = t('iam.login.errors.generic');
    }
    const details = extractFieldDetails(error?.problemDetails);
    serverFieldDetails.value = details.filter((d) => d !== serverError.value);
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <auth-shell max-width="460px" card-padding="2.25rem">
    <div class="auth-header">
      <span class="auth-badge">{{ t('iam.login.badge') }}</span>
      <h1 class="auth-title">{{ t('iam.login.title') }}</h1>
      <p class="auth-subtitle">{{ t('iam.login.subtitle') }}</p>
    </div>

    <div v-if="hasServerError" class="auth-alert" role="alert">
      <i class="pi pi-exclamation-circle auth-alert__icon" aria-hidden="true" />
      <div class="auth-alert__content">
        <p class="auth-alert__message">{{ serverError }}</p>
        <ul v-if="serverFieldDetails.length" class="auth-alert__list">
          <li v-for="(detail, index) in serverFieldDetails" :key="index">{{ detail }}</li>
        </ul>
      </div>
    </div>

    <form class="auth-form" novalidate @submit.prevent="handleSubmit">
      <div class="field">
        <label for="login-username">{{ t('iam.login.username') }}</label>
        <pv-input-text
            id="login-username"
            v-model="form.username"
            class="w-full"
            autocomplete="username"
            :placeholder="t('iam.login.usernamePlaceholder')"
            :invalid="Boolean(fieldErrors.username)"
        />
        <small v-if="fieldErrors.username" class="field-error">{{ t(fieldErrors.username) }}</small>
      </div>

      <div class="field">
        <label for="login-password">{{ t('iam.login.password') }}</label>
        <div class="password-field">
          <pv-input-text
              id="login-password"
              v-model="form.password"
              :type="showPassword ? 'text' : 'password'"
              class="w-full password-field__input"
              autocomplete="current-password"
              :placeholder="t('iam.login.passwordPlaceholder')"
              :invalid="Boolean(fieldErrors.password)"
          />
          <button
              type="button"
              class="password-toggle"
              :aria-label="showPassword ? t('iam.login.hidePassword') : t('iam.login.showPassword')"
              :aria-pressed="showPassword"
              @click="showPassword = !showPassword"
          >
            <i :class="['pi', showPassword ? 'pi-eye-slash' : 'pi-eye']" aria-hidden="true" />
          </button>
        </div>
        <small v-if="fieldErrors.password" class="field-error">{{ t(fieldErrors.password) }}</small>
      </div>

      <pv-button
          type="submit"
          class="cta w-full"
          icon="pi pi-sign-in"
          :label="submitting ? t('iam.login.submitting') : t('iam.login.submit')"
          :loading="submitting"
          :disabled="submitting"
      />
    </form>

    <div class="auth-footer">
      <span>{{ t('iam.login.noAccount') }}</span>
      <router-link to="/register" class="auth-link">{{ t('iam.login.registerLink') }}</router-link>
    </div>
  </auth-shell>
</template>

<style scoped>
.auth-header {
  margin-bottom: 1.5rem;
}

.auth-badge {
  display: inline-block;
  padding: 0.28rem 0.75rem;
  border-radius: 999px;
  background: #e6f4f5;
  color: var(--pt-teal-strong);
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  margin-bottom: 0.75rem;
}

.auth-title {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 800;
  color: var(--pt-navy-900);
  line-height: 1.25;
}

.auth-subtitle {
  margin: 0.45rem 0 0;
  font-size: 0.875rem;
  color: var(--pt-muted);
  line-height: 1.5;
}

.auth-alert {
  display: flex;
  align-items: flex-start;
  gap: 0.65rem;
  padding: 0.85rem 1rem;
  margin-bottom: 1.25rem;
  border-radius: 10px;
  background: var(--pt-red-bg);
  border: 1px solid #f3c4cb;
  color: var(--pt-red);
  font-size: 0.8125rem;
}

.auth-alert__icon {
  margin-top: 0.15rem;
  flex-shrink: 0;
}

.auth-alert__content {
  min-width: 0;
}

.auth-alert__message {
  margin: 0;
  font-weight: 600;
}

.auth-alert__list {
  margin: 0.35rem 0 0;
  padding-left: 1.1rem;
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.field label {
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--pt-navy-700);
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

.field-error {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--pt-red);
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
  margin-top: 0.35rem;
  padding: 0.75rem 1.1rem;
  border-radius: 10px;
  font-size: 0.875rem;
  font-weight: 700;
}

.auth-footer {
  margin-top: 1.5rem;
  padding-top: 1.25rem;
  border-top: 1px solid var(--pt-border);
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.4rem;
  font-size: 0.8125rem;
  color: var(--pt-muted);
}

.auth-link {
  font-weight: 700;
  color: var(--pt-teal-strong);
}

.auth-link:hover {
  text-decoration: underline;
}
</style>
