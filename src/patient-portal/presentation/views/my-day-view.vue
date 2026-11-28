<script setup>
import { ref, computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import { useToast } from "primevue/usetoast";
import { usePrescriptionStore } from "../../../prescription/application/prescription.store.js";
import useIamStore from "../../../iam/application/iam.store.js";
import { PatientsApi } from "../../../patients/infrastructure/patients-api.js";
import { PatientAssembler } from "../../../patients/infrastructure/patient.assembler.js";

const router = useRouter();
const toast = useToast();
const { t } = useI18n();
const prescriptionStore = usePrescriptionStore();
const iamStore = useIamStore();
const patientsApi = new PatientsApi();

const linkedPatient = ref(null);

onMounted(async () => {
  if (!prescriptionStore.prescriptionsLoaded) {
    prescriptionStore.fetchPrescriptions();
  }
  if (iamStore.currentPatientId != null) {
    try {
      const response = await patientsApi.getPatientById(iamStore.currentPatientId);
      if (response?.data) {
        linkedPatient.value = PatientAssembler.toEntityFromResource(response.data);
      }
    } catch {
      linkedPatient.value = null;
    }
  }
});

const patientDisplayName = computed(() =>
  linkedPatient.value?.fullName || iamStore.currentFullName || iamStore.currentUsername || t('iam.roles.Patient')
);
const firstName = computed(() => patientDisplayName.value.split(' ')[0] || patientDisplayName.value);

const nextActivity = computed(() =>
  prescriptionStore.patientExercises.find(e => !e.isDone) || prescriptionStore.patientExercises[0] || null
);

const isActivityDone = computed(() => {
  return nextActivity.value ? Boolean(nextActivity.value.isDone) : false;
});

const completedCount = computed(() => prescriptionStore.patientExercises.filter(e => e.isDone).length);
const totalCount = computed(() => prescriptionStore.patientExercises.length);
const routinePercent = computed(() => (totalCount.value > 0 ? Math.round((completedCount.value / totalCount.value) * 100) : 0));

const showGuideDialog = ref(false);
const showTechDetailDialog = ref(false);

const weeklyAdherence = [
  { dayKey: 'patient-portal.my-day.days.mon', value: 100, active: true },
  { dayKey: 'patient-portal.my-day.days.tue', value: 80, active: true },
  { dayKey: 'patient-portal.my-day.days.wed', value: 100, active: true },
  { dayKey: 'patient-portal.my-day.days.thu', value: 75, active: true },
  { dayKey: 'patient-portal.my-day.days.fri', value: 100, active: true },
  { dayKey: 'patient-portal.my-day.days.sat', value: 75, active: true, isToday: true },
  { dayKey: 'patient-portal.my-day.days.sun', value: 0, active: false }
];

function markActivityDone() {
  if (!nextActivity.value) return;
  prescriptionStore.markExerciseDone(nextActivity.value.id, 4);
  toast.add({
    severity: 'success',
    summary: t('patient-portal.my-day.toast-done-title'),
    detail: t('patient-portal.my-day.toast-done-detail', { title: nextActivity.value.title }),
    life: 3500
  });
}

function startWalkSession() {
  router.push('/patient/live-telemetry');
}
</script>

<template>
  <div class="my-day-page">
    <!-- Greeting & Top Actions -->
    <header class="greeting-header">
      <div class="greeting-text">
        <h1 class="greeting-title">{{ t('patient-portal.my-day.greeting', { name: firstName }) }}</h1>
        <p class="greeting-subtitle">
          {{ t('patient-portal.my-day.subtitle') }}
        </p>
      </div>

      <div class="greeting-actions">
        <pv-button
            class="btn-start-walk"
            icon="pi pi-play-circle"
            :label="t('patient-portal.my-day.action-walk')"
            @click="startWalkSession"
        />
        <pv-button
            class="btn-plan-today"
            :label="t('patient-portal.my-day.action-plan')"
            outlined
            @click="router.push('/patient/exercises')"
        />
      </div>
    </header>

    <!-- 4 Metric KPI Cards -->
    <section class="kpi-grid">
      <!-- Card 1: Pasos -->
      <article class="kpi-card">
        <div class="kpi-card__top">
          <span class="kpi-label">{{ t('patient-portal.my-day.steps-title') }}</span>
          <span class="kpi-meta">{{ t('patient-portal.my-day.steps-target') }}</span>
        </div>
        <div class="kpi-card__main">
          <span class="kpi-number">4,250</span>
          <span class="kpi-percent">85%</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width: 85%;" />
        </div>
      </article>

      <!-- Card 2: Simetría -->
      <article class="kpi-card">
        <div class="kpi-card__top">
          <span class="kpi-label">{{ t('patient-portal.my-day.symmetry-title') }}</span>
          <span class="badge-tag badge-tag--green">{{ t('patient-portal.my-day.symmetry-optimal') }}</span>
        </div>
        <div class="kpi-card__main">
          <span class="kpi-number">91%</span>
          <span class="kpi-unit">{{ t('patient-portal.my-day.symmetry-unit') }}</span>
        </div>
        <p class="kpi-subtext">{{ t('patient-portal.my-day.symmetry-distribution') }}</p>
      </article>

      <!-- Card 3: Cadencia -->
      <article class="kpi-card">
        <div class="kpi-card__top">
          <span class="kpi-label">{{ t('patient-portal.my-day.cadence-title') }}</span>
          <span class="kpi-meta">{{ t('patient-portal.my-day.cadence-meta') }}</span>
        </div>
        <div class="kpi-card__main">
          <span class="kpi-number">96</span>
          <span class="kpi-unit">{{ t('patient-portal.my-day.cadence-unit') }}</span>
        </div>
        <p class="kpi-subtext kpi-subtext--accent">{{ t('patient-portal.my-day.cadence-trend') }}</p>
      </article>

      <!-- Card 4: Rutina -->
      <article class="kpi-card">
        <div class="kpi-card__top">
          <span class="kpi-label">{{ t('patient-portal.my-day.routine-title') }}</span>
          <span class="kpi-meta">{{ completedCount }}/{{ totalCount }}</span>
        </div>
        <div class="kpi-card__main">
          <span class="kpi-number">{{ routinePercent }}%</span>
          <span class="kpi-unit">{{ t('patient-portal.my-day.routine-completed') }}</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" :style="{ width: `${routinePercent}%` }" />
        </div>
      </article>
    </section>

    <!-- Middle Row: Next Prescribed Activity & Weekly Adherence -->
    <section class="middle-grid">
      <!-- Activity Card -->
      <article class="prescribed-card">
        <div class="prescribed-card__top">
          <span class="prescribed-tag">{{ t('patient-portal.my-day.next-activity-tag') }}</span>
          <span
              class="badge-pill"
              :class="isActivityDone ? 'badge-pill--done' : 'badge-pill--pending'"
          >
            {{ isActivityDone ? t('patient-portal.my-day.status-done-today') : t('patient-portal.my-day.status-pending-today') }}
          </span>
        </div>

        <template v-if="nextActivity">
          <h2 class="activity-title">{{ nextActivity.title }}</h2>
          <p class="activity-desc">
            {{ nextActivity.instructions }}
          </p>

          <!-- 3 Parameters Box -->
          <div class="params-box">
            <div v-if="nextActivity.param1" class="param-col">
              <span class="param-label">{{ t('patient-portal.my-day.param-detail') }}</span>
              <span class="param-val">{{ nextActivity.param1 }}</span>
            </div>
            <div v-if="nextActivity.param2" class="param-col">
              <span class="param-label">{{ t('patient-portal.my-day.param-target') }}</span>
              <span class="param-val">{{ nextActivity.param2 }}</span>
            </div>
            <div v-if="nextActivity.param3" class="param-col">
              <span class="param-label">{{ t('patient-portal.my-day.param-rest') }}</span>
              <span class="param-val">{{ nextActivity.param3 }}</span>
            </div>
          </div>

          <!-- Activity Action Buttons -->
          <div class="activity-actions">
            <button
                type="button"
                class="btn-guide"
                @click="showGuideDialog = true"
            >
              {{ t('patient-portal.my-day.start-guide') }}
            </button>
            <button
                type="button"
                class="btn-mark-done"
                :disabled="isActivityDone"
                @click="markActivityDone"
            >
              {{ isActivityDone ? t('patient-portal.my-day.marked-done') : t('patient-portal.my-day.mark-done') }}
            </button>
          </div>
        </template>
        <p v-else class="activity-desc">
          {{ t('patient-portal.my-day.no-exercises') }}
        </p>
      </article>

      <!-- Adherence Card -->
      <article class="adherence-card">
        <div class="adherence-card__top">
          <h2 class="adherence-title">{{ t('patient-portal.my-day.adherence-title') }}</h2>
          <span class="week-text">{{ t('patient-portal.my-day.adherence-week') }}</span>
        </div>

        <!-- Bar chart matching screenshot -->
        <div class="bar-chart-container">
          <div
              v-for="item in weeklyAdherence"
              :key="item.dayKey"
              class="bar-column"
          >
            <span v-if="item.value > 0" class="bar-percent">{{ item.value }}%</span>
            <span v-else class="bar-percent bar-percent--empty">-</span>
            <div class="bar-track">
              <div
                  v-if="item.value > 0"
                  class="bar-fill"
                  :class="{ 'bar-fill--today': item.isToday }"
                  :style="{ height: `${item.value}%` }"
              />
            </div>
            <span class="bar-day">{{ t(item.dayKey) }}</span>
          </div>
        </div>

        <div class="adherence-card__footer">
          <span class="avg-text"><strong>{{ t('patient-portal.my-day.adherence-title') }}:</strong> 88%</span>
          <router-link to="/patient/gait-history" class="history-link">
            {{ t('patient-portal.my-day.view-history') }}
          </router-link>
        </div>
      </article>
    </section>

    <!-- Bottom Row: Fisioterapeuta & Dispositivo Activo -->
    <section class="bottom-grid">
      <!-- Therapist Card -->
      <article class="info-card">
        <div class="avatar-box avatar-box--teal">FT</div>
        <div class="info-card__content">
          <span class="info-category">{{ t('patient-portal.my-day.therapist-title') }}</span>
          <h3 class="info-title">{{ t('patient-portal.my-day.therapist-team') }}</h3>
          <p class="info-meta">{{ t('patient-portal.my-day.therapist-meta') }}</p>
          <div class="info-actions">
            <router-link to="/patient/messages" class="action-btn-link">
              <i class="pi pi-envelope" /> {{ t('patient-portal.my-day.send-message') }}
            </router-link>
          </div>
        </div>
      </article>

      <!-- Active Device Card -->
      <article class="info-card">
        <div class="avatar-box avatar-box--navy">
          <i class="pi pi-box" />
        </div>
        <div class="info-card__content">
          <span class="info-category">{{ t('patient-portal.my-day.device-title') }}</span>
          <h3 class="info-title">{{ linkedPatient?.amputation || t('patient-portal.my-day.device-assigned') }}</h3>
          <p class="info-meta">{{ t('patient-portal.my-day.device-serial') }}: {{ linkedPatient?.prosthesisCode || t('patient-portal.my-day.device-unlinked') }}</p>
          <div class="info-actions">
            <span class="status-chip-green">{{ t('patient-portal.my-day.device-status') }}: {{ linkedPatient?.status || t('patient-portal.my-day.device-active') }}</span>
            <button
                type="button"
                class="action-btn-link ml-auto"
                @click="showTechDetailDialog = true"
            >
              {{ t('patient-portal.my-day.tech-detail') }}
            </button>
          </div>
        </div>
      </article>
    </section>

    <!-- Interactive Guide Dialog -->
    <pv-dialog
        v-model:visible="showGuideDialog"
        modal
        :header="nextActivity ? t('patient-portal.my-day.guide-header-with-title', { title: nextActivity.title }) : t('patient-portal.my-day.guide-header')"
        :style="{ width: '500px' }"
    >
      <div class="guide-dialog-content">
        <ol class="steps-list">
          <li><strong>{{ t('patient-portal.my-day.guide-step-1-label') }}</strong> {{ t('patient-portal.my-day.guide-step-1-text') }}</li>
          <li><strong>{{ t('patient-portal.my-day.guide-step-2-label') }}</strong> {{ t('patient-portal.my-day.guide-step-2-text') }}</li>
          <li><strong>{{ t('patient-portal.my-day.guide-step-3-label') }}</strong> {{ t('patient-portal.my-day.guide-step-3-text') }}</li>
          <li><strong>{{ t('patient-portal.my-day.guide-step-4-label') }}</strong> {{ t('patient-portal.my-day.guide-step-4-text') }}</li>
        </ol>
      </div>
      <template #footer>
        <pv-button :label="t('patient-portal.my-day.guide-close')" text @click="showGuideDialog = false" />
        <pv-button v-if="nextActivity" :label="t('patient-portal.my-day.guide-complete')" severity="success" @click="() => { showGuideDialog = false; markActivityDone(); }" />
      </template>
    </pv-dialog>

    <!-- Technical Details Dialog -->
    <pv-dialog
        v-model:visible="showTechDetailDialog"
        modal
        :header="t('patient-portal.my-day.tech-header', { code: linkedPatient?.prosthesisCode || t('patient-portal.my-day.tech-default-device') })"
        :style="{ width: '480px' }"
    >
      <div class="tech-dialog-content">
        <p><strong>{{ t('patient-portal.my-day.tech-patient') }}</strong> {{ patientDisplayName }} <span v-if="linkedPatient?.kLevel">({{ linkedPatient.kLevel }})</span></p>
        <p><strong>{{ t('patient-portal.my-day.tech-amputation') }}</strong> {{ linkedPatient?.amputation || t('patient-portal.my-day.tech-not-specified') }}</p>
        <p><strong>{{ t('patient-portal.my-day.tech-code') }}</strong> {{ linkedPatient?.prosthesisCode || t('patient-portal.my-day.tech-not-assigned') }}</p>
      </div>
      <template #footer>
        <pv-button :label="t('patient-portal.my-day.tech-ack')" severity="info" @click="showTechDetailDialog = false" />
      </template>
    </pv-dialog>
  </div>
</template>

<style scoped>
.my-day-page {
  display: flex;
  flex-direction: column;
  gap: 1.75rem;
}

/* Greeting Header */
.greeting-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 1.25rem;
}

.greeting-title {
  margin: 0;
  font-size: 1.85rem;
  font-weight: 800;
  color: var(--pt-navy-900);
  line-height: 1.2;
}

.greeting-subtitle {
  margin: 0.35rem 0 0;
  font-size: 0.84375rem;
  color: #64748b;
}

.greeting-actions {
  display: flex;
  align-items: center;
  gap: 0.85rem;
}

.btn-start-walk {
  background: #0f766e !important;
  border-color: #0f766e !important;
  color: #ffffff !important;
  font-weight: 700;
  font-size: 0.8125rem;
  border-radius: 9px;
  padding: 0.65rem 1.2rem;
}

.btn-plan-today {
  border-color: #cbd5e1 !important;
  color: var(--pt-navy-900) !important;
  font-weight: 700;
  font-size: 0.8125rem;
  border-radius: 9px;
  padding: 0.65rem 1.2rem;
  background: #ffffff !important;
}

/* 4 KPI Grid */
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1.25rem;
}

.kpi-card {
  background: #ffffff;
  border-radius: 14px;
  border: 1px solid var(--pt-border);
  box-shadow: 0 1px 3px rgba(10, 31, 51, 0.04);
  padding: 1.25rem 1.4rem;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 125px;
}

.kpi-card__top {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.kpi-label {
  font-size: 0.65625rem;
  font-weight: 800;
  letter-spacing: 0.05em;
  color: #64748b;
  text-transform: uppercase;
}

.kpi-meta {
  font-size: 0.71875rem;
  font-weight: 700;
  color: #0f766e;
}

.badge-tag--green {
  background: #eaf7f0;
  color: #16a34a;
  font-size: 0.65625rem;
  font-weight: 700;
  padding: 0.15rem 0.5rem;
  border-radius: 999px;
}

.kpi-card__main {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  margin: 0.5rem 0;
}

.kpi-number {
  font-size: 1.75rem;
  font-weight: 800;
  color: var(--pt-navy-900);
  line-height: 1;
}

.kpi-percent, .kpi-unit {
  font-size: 0.78125rem;
  font-weight: 700;
  color: #0f766e;
}

.kpi-subtext {
  margin: 0;
  font-size: 0.71875rem;
  color: #64748b;
}

.kpi-subtext--accent {
  color: #0f766e;
  font-weight: 600;
}

.progress-track {
  height: 6px;
  border-radius: 999px;
  background: #e2e8f0;
  overflow: hidden;
  margin-top: 0.25rem;
}

.progress-fill {
  height: 100%;
  background: #0f766e;
  border-radius: 999px;
}

/* Middle Grid */
.middle-grid {
  display: grid;
  grid-template-columns: 1.15fr 0.85fr;
  gap: 1.5rem;
}

.prescribed-card {
  background: #ffffff;
  border-radius: 16px;
  border: 1px solid var(--pt-border);
  box-shadow: 0 1px 3px rgba(10, 31, 51, 0.04);
  padding: 1.75rem 2rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.prescribed-card__top {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.prescribed-tag {
  font-size: 0.65625rem;
  font-weight: 800;
  letter-spacing: 0.05em;
  color: #0f766e;
  text-transform: uppercase;
}

.badge-pill {
  font-size: 0.6875rem;
  font-weight: 700;
  padding: 0.2rem 0.65rem;
  border-radius: 999px;
}

.badge-pill--pending {
  background: #fef3c7;
  color: #d97706;
}

.badge-pill--done {
  background: #eaf7f0;
  color: #16a34a;
}

.activity-title {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 800;
  color: var(--pt-navy-900);
}

.activity-desc {
  margin: 0;
  font-size: 0.84375rem;
  color: #475569;
  line-height: 1.55;
}

.params-box {
  display: flex;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 0.85rem 1rem;
  margin: 0.25rem 0;
}

.param-col {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
}

.param-col:not(:last-child) {
  border-right: 1px solid #e2e8f0;
}

.param-label {
  font-size: 0.625rem;
  font-weight: 800;
  color: #64748b;
  letter-spacing: 0.05em;
}

.param-val {
  font-size: 1rem;
  font-weight: 800;
  color: var(--pt-navy-900);
}

.activity-actions {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-top: auto;
  padding-top: 0.5rem;
}

.btn-guide {
  background: #0f766e;
  color: #ffffff;
  border: none;
  font-size: 0.8125rem;
  font-weight: 700;
  padding: 0.65rem 1.25rem;
  border-radius: 8px;
  cursor: pointer;
  transition: opacity 0.15s ease;
}

.btn-guide:hover {
  opacity: 0.9;
}

.btn-mark-done {
  background: #ffffff;
  color: #334155;
  border: 1px solid #cbd5e1;
  font-size: 0.8125rem;
  font-weight: 700;
  padding: 0.65rem 1.25rem;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.btn-mark-done:hover:not(:disabled) {
  border-color: #94a3b8;
  background: #f8fafc;
}

.btn-mark-done:disabled {
  background: #eaf7f0;
  color: #16a34a;
  border-color: #bbf7d0;
  cursor: default;
}

/* Adherence Card */
.adherence-card {
  background: #ffffff;
  border-radius: 16px;
  border: 1px solid var(--pt-border);
  box-shadow: 0 1px 3px rgba(10, 31, 51, 0.04);
  padding: 1.75rem 2rem;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.adherence-card__top {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.adherence-title {
  margin: 0;
  font-size: 1.125rem;
  font-weight: 800;
  color: var(--pt-navy-900);
}

.week-text {
  font-size: 0.75rem;
  font-weight: 700;
  color: #64748b;
}

.bar-chart-container {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  height: 160px;
  padding: 1.5rem 0 0.5rem;
  gap: 0.75rem;
}

.bar-column {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  height: 100%;
  justify-content: flex-end;
  gap: 0.4rem;
}

.bar-percent {
  font-size: 0.625rem;
  font-weight: 700;
  color: #475569;
}

.bar-percent--empty {
  color: #cbd5e1;
}

.bar-track {
  width: 28px;
  height: 100px;
  background: #f1f5f9;
  border-radius: 6px;
  display: flex;
  align-items: flex-end;
  overflow: hidden;
}

.bar-fill {
  width: 100%;
  background: #0d9488;
  border-radius: 6px;
  transition: height 0.3s ease;
}

.bar-fill--today {
  background: #10b981;
}

.bar-day {
  font-size: 0.6875rem;
  font-weight: 700;
  color: #64748b;
}

.adherence-card__footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 1rem;
  border-top: 1px solid #f1f5f9;
  font-size: 0.8125rem;
}

.history-link {
  color: #0f766e;
  font-weight: 700;
  text-decoration: none;
}

.history-link:hover {
  text-decoration: underline;
}

/* Bottom Grid */
.bottom-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1.5rem;
}

.info-card {
  background: #ffffff;
  border-radius: 14px;
  border: 1px solid var(--pt-border);
  box-shadow: 0 1px 3px rgba(10, 31, 51, 0.04);
  padding: 1.35rem 1.5rem;
  display: flex;
  align-items: center;
  gap: 1.25rem;
}

.avatar-box {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  font-size: 1.15rem;
  flex-shrink: 0;
}

.avatar-box--teal {
  background: #e6f4f5;
  color: #0f766e;
}

.avatar-box--navy {
  background: #e2e8f0;
  color: var(--pt-navy-900);
}

.info-card__content {
  flex: 1;
  min-width: 0;
}

.info-category {
  font-size: 0.625rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  color: #64748b;
}

.info-title {
  margin: 0.15rem 0 0;
  font-size: 1rem;
  font-weight: 800;
  color: var(--pt-navy-900);
}

.info-meta {
  margin: 0.2rem 0 0.6rem;
  font-size: 0.75rem;
  color: #64748b;
}

.info-actions {
  display: flex;
  align-items: center;
  gap: 1rem;
  font-size: 0.75rem;
}

.action-btn-link {
  color: #0f766e;
  font-weight: 700;
  text-decoration: none;
  background: transparent;
  border: none;
  padding: 0;
  cursor: pointer;
}

.action-btn-link:hover {
  text-decoration: underline;
}

.next-date {
  color: #64748b;
}

.status-chip-green {
  background: #eaf7f0;
  color: #16a34a;
  font-weight: 700;
  padding: 0.15rem 0.5rem;
  border-radius: 999px;
  font-size: 0.6875rem;
}

.ml-auto {
  margin-left: auto;
}

.guide-dialog-content ol {
  padding-left: 1.25rem;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  font-size: 0.84375rem;
  color: #334155;
  line-height: 1.5;
}

.tech-dialog-content p {
  margin: 0.5rem 0;
  font-size: 0.84375rem;
  color: #334155;
}

@media (max-width: 1024px) {
  .kpi-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  .middle-grid {
    grid-template-columns: 1fr;
  }
  .bottom-grid {
    grid-template-columns: 1fr;
  }
}
</style>
