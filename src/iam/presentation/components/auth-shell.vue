<script setup>
import { useI18n } from "vue-i18n";
import LanguageSwitcher from "../../../shared/presentation/components/language-switcher.vue";
import SurfaceCard from "../../../shared/presentation/components/surface-card.vue";

defineProps({
  maxWidth: { type: String, default: '460px' },
  cardPadding: { type: String, default: '2.25rem' }
});

const { t } = useI18n();
</script>

<template>
  <div class="auth-portal">
    <header class="auth-portal__header">
      <router-link to="/login" class="brand">
        <img class="brand__logo" src="/prothia-logo.png" alt="" aria-hidden="true" />
        <div>
          <span class="brand__name">PROTHIA</span>
          <span class="brand__tagline">{{ t('role-selection.system-tag') }}</span>
        </div>
      </router-link>
      <div class="auth-portal__header-actions">
        <language-switcher />
      </div>
    </header>

    <main class="auth-portal__main">
      <div class="auth-portal__container" :style="{ maxWidth }">
        <surface-card :padding="cardPadding" class="auth-portal__card">
          <slot />
        </surface-card>
      </div>
    </main>

    <footer class="auth-portal__footer">
      <p>Prothia Healthcare IoT Platform • Seniors in Process © 2026</p>
    </footer>
  </div>
</template>

<style scoped>
.auth-portal {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: linear-gradient(180deg, #f7f9fb 0%, #eef3f7 100%);
  color: var(--pt-ink);
}

.auth-portal__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  padding: 1.1rem 2.5rem;
  background: var(--pt-surface);
  border-bottom: 1px solid var(--pt-border);
}

.brand {
  display: flex;
  align-items: center;
  gap: 0.85rem;
  min-width: 0;
}

.brand__logo {
  width: 34px;
  height: 34px;
  border-radius: 8px;
  background: #ffffff;
  object-fit: contain;
  flex-shrink: 0;
}

.brand__name {
  display: block;
  font-size: 1.125rem;
  font-weight: 800;
  color: var(--pt-navy-900);
  line-height: 1.2;
  letter-spacing: 0.02em;
}

.brand__tagline {
  display: block;
  font-size: 0.625rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: var(--pt-teal-strong);
  text-transform: uppercase;
}

.auth-portal__header-actions {
  flex-shrink: 0;
}

.auth-portal__main {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2.5rem 1.25rem;
  width: 100%;
}

.auth-portal__container {
  width: 100%;
  margin: 0 auto;
}

.auth-portal__footer {
  text-align: center;
  padding: 1.25rem 1rem;
  font-size: 0.75rem;
  color: var(--pt-muted);
  border-top: 1px solid var(--pt-border);
  background: var(--pt-surface);
}

.auth-portal__footer p {
  margin: 0;
}

@media (max-width: 640px) {
  .auth-portal__header {
    padding: 0.9rem 1rem;
  }
  .brand__tagline {
    display: none;
  }
  .auth-portal__main {
    padding: 1.5rem 1rem;
  }
}

@media (max-width: 520px) {
  .auth-portal__card {
    padding: 1.5rem 1.25rem !important;
  }
}
</style>
