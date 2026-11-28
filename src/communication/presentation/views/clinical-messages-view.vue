<script setup>
import { computed, nextTick, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { useRouter } from "vue-router";
import { useToast } from "primevue/usetoast";
import usePatientStore from "../../../patients/application/patient.store.js";
import useCommunicationStore from "../../application/communication.store.js";
import useIamStore from "../../../iam/application/iam.store.js";
import AvatarInitials from "../../../shared/presentation/components/avatar-initials.vue";
import StatusBadge from "../../../shared/presentation/components/status-badge.vue";

const { t } = useI18n();
const router = useRouter();
const toast = useToast();
const patientStore = usePatientStore();
const communicationStore = useCommunicationStore();
const iamStore = useIamStore();

const searchQuery = ref("");
const selectedPatientId = ref(null);
const draftMessage = ref("");
const sending = ref(false);
const loadingThread = ref(false);
const streamRef = ref(null);

const filteredPatients = computed(() => {
  const list = Array.isArray(patientStore.patients) ? patientStore.patients : [];
  const q = searchQuery.value.trim().toLowerCase();
  if (!q) return list;
  return list.filter((p) => {
    const name = String(p.fullName || "").toLowerCase();
    const dni = String(p.dni || "").toLowerCase();
    const prosthesis = String(p.prosthesisId || "").toLowerCase();
    return name.includes(q) || dni.includes(q) || prosthesis.includes(q);
  });
});

const selectedPatient = computed(() => {
  if (selectedPatientId.value == null) return null;
  return patientStore.patients.find((p) => Number(p.id) === Number(selectedPatientId.value)) || null;
});

const threadMessages = computed(() => {
  const list = Array.isArray(communicationStore.messages) ? communicationStore.messages : [];
  if (selectedPatientId.value == null) return [];
  return list.filter(
    (m) => m.patientId == null || Number(m.patientId) === Number(selectedPatientId.value)
  );
});

async function scrollToBottom() {
  await nextTick();
  if (streamRef.value) {
    streamRef.value.scrollTop = streamRef.value.scrollHeight;
  }
}

async function loadConversation(patientId) {
  if (patientId == null) return;
  loadingThread.value = true;
  try {
    await communicationStore.fetchMessages(patientId);
    await scrollToBottom();
  } finally {
    loadingThread.value = false;
  }
}

async function selectPatient(patient) {
  if (!patient || Number(patient.id) === Number(selectedPatientId.value)) return;
  selectedPatientId.value = patient.id;
  await loadConversation(patient.id);
}

async function handleSend() {
  const text = draftMessage.value.trim();
  if (!text || !selectedPatient.value || sending.value) return;

  sending.value = true;
  draftMessage.value = "";
  try {
    const senderName = iamStore.currentFullName || iamStore.currentUsername || t("clinicalMessages.clinicianFallback");
    await communicationStore.sendMessage(
      text,
      senderName,
      t("clinicalMessages.clinicianRoleLabel"),
      "therapist",
      selectedPatient.value.id
    );
    await scrollToBottom();
  } catch (error) {
    draftMessage.value = text;
    toast.add({
      severity: "error",
      summary: t("clinicalMessages.sendErrorTitle"),
      detail: error?.userMessage || t("clinicalMessages.sendError"),
      life: 4000
    });
  } finally {
    sending.value = false;
  }
}

function isOutgoingClinical(msg) {
  return msg.sender === "therapist" || msg.sender === "technician";
}

function goToPatients() {
  router.push("/patients");
}

watch(
  () => threadMessages.value.length,
  () => {
    scrollToBottom();
  }
);

onMounted(async () => {
  await patientStore.fetchPatients();
  if (patientStore.patients.length > 0) {
    selectedPatientId.value = patientStore.patients[0].id;
    await loadConversation(selectedPatientId.value);
  }
});
</script>

<template>
  <div class="clinical-messages-page">
    <aside class="patients-panel" :aria-label="t('clinicalMessages.patientsTitle')">
      <div class="patients-panel__header">
        <div class="patients-panel__title-row">
          <h2 class="patients-panel__title">{{ t("clinicalMessages.patientsTitle") }}</h2>
          <span class="patients-panel__count">{{ patientStore.patients.length }}</span>
        </div>
        <div class="patients-panel__search">
          <i class="pi pi-search patients-panel__search-icon" aria-hidden="true" />
          <pv-input-text
            v-model="searchQuery"
            :placeholder="t('clinicalMessages.searchPlaceholder')"
            class="w-full patients-panel__search-input"
          />
        </div>
      </div>

      <div v-if="!filteredPatients.length" class="patients-panel__empty">
        <i class="pi pi-users patients-panel__empty-icon" aria-hidden="true" />
        <p>{{ t("clinicalMessages.noPatients") }}</p>
        <pv-button
          v-if="!patientStore.patients.length"
          type="button"
          size="small"
          outlined
          icon="pi pi-user-plus"
          :label="t('clinicalMessages.goToPatients')"
          @click="goToPatients"
        />
      </div>

      <ul v-else class="patient-list">
        <li v-for="patient in filteredPatients" :key="patient.id">
          <button
            type="button"
            class="patient-item"
            :class="{ 'patient-item--active': Number(patient.id) === Number(selectedPatientId) }"
            @click="selectPatient(patient)"
          >
            <avatar-initials :name="patient.fullName || '?'" tone="teal" />
            <div class="patient-item__info">
              <strong class="patient-item__name">{{ patient.fullName }}</strong>
              <span class="patient-item__meta">
                DNI {{ patient.dni || "—" }} · {{ patient.prosthesisId || "—" }}
              </span>
            </div>
            <i class="pi pi-chevron-right patient-item__arrow" aria-hidden="true" />
          </button>
        </li>
      </ul>
    </aside>

    <section class="chat-panel">
      <template v-if="selectedPatient">
        <header class="chat-panel__header">
          <div class="chat-panel__patient">
            <avatar-initials :name="selectedPatient.fullName || '?'" tone="navy" />
            <div>
              <h2 class="chat-panel__name">{{ selectedPatient.fullName }}</h2>
              <p class="chat-panel__meta">
                DNI {{ selectedPatient.dni || "—" }} · {{ selectedPatient.amputationLevel || "—" }}
              </p>
            </div>
          </div>
          <div class="chat-panel__actions">
            <status-badge tone="success">{{ selectedPatient.status || t("clinicalMessages.activeStatus") }}</status-badge>
            <pv-button
              type="button"
              text
              size="small"
              icon="pi pi-refresh"
              :loading="loadingThread"
              :label="t('clinicalMessages.refreshAction')"
              @click="loadConversation(selectedPatient.id)"
            />
          </div>
        </header>

        <div ref="streamRef" class="messages-stream">
          <div v-if="loadingThread && !threadMessages.length" class="thread-state">
            <i class="pi pi-spin pi-spinner thread-state__icon" aria-hidden="true" />
            <p>{{ t("clinicalMessages.loadingMessages") }}</p>
          </div>

          <div v-else-if="!threadMessages.length" class="thread-state">
            <i class="pi pi-comments thread-state__icon" aria-hidden="true" />
            <p class="thread-state__title">{{ t("clinicalMessages.emptyThread") }}</p>
            <p class="thread-state__hint">{{ t("clinicalMessages.emptyThreadHint") }}</p>
          </div>

          <template v-else>
            <div
              v-for="msg in threadMessages"
              :key="msg.id"
              class="msg-wrapper"
              :class="{
                'msg-wrapper--outgoing': isOutgoingClinical(msg),
                'msg-wrapper--incoming': !isOutgoingClinical(msg) && !msg.isSystem && msg.sender !== 'system',
                'msg-wrapper--system': msg.isSystem || msg.sender === 'system'
              }"
            >
              <div v-if="msg.isSystem || msg.sender === 'system'" class="system-pill">
                <i class="pi pi-info-circle" aria-hidden="true" />
                <span>{{ msg.text }}</span>
                <span class="system-pill__time">{{ msg.timestamp }}</span>
              </div>

              <div v-else class="bubble">
                <div class="bubble__header">
                  <span class="bubble__sender">{{ msg.senderName || selectedPatient.fullName }}</span>
                  <span v-if="msg.senderRole" class="bubble__role">{{ msg.senderRole }}</span>
                </div>
                <p class="bubble__text">{{ msg.text }}</p>
                <div class="bubble__footer">
                  <span class="bubble__time">{{ msg.timestamp }}</span>
                </div>
              </div>
            </div>
          </template>
        </div>

        <form class="chat-input-bar" @submit.prevent="handleSend">
          <pv-input-text
            v-model="draftMessage"
            :placeholder="t('clinicalMessages.inputPlaceholder', { name: selectedPatient.fullName })"
            class="chat-input-bar__field"
            :disabled="sending"
          />
          <pv-button
            type="submit"
            icon="pi pi-send"
            :label="t('clinicalMessages.sendAction')"
            :loading="sending"
            :disabled="!draftMessage.trim() || sending"
          />
        </form>
      </template>

      <div v-else class="thread-state thread-state--full">
        <i class="pi pi-inbox thread-state__icon" aria-hidden="true" />
        <p class="thread-state__title">{{ t("clinicalMessages.selectPatientTitle") }}</p>
        <p class="thread-state__hint">{{ t("clinicalMessages.selectPatientSubtitle") }}</p>
      </div>
    </section>
  </div>
</template>

<style scoped>
.clinical-messages-page {
  max-width: 1180px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: 310px minmax(0, 1fr);
  gap: 1.25rem;
  height: calc(100vh - 150px);
  min-height: 520px;
}

.patients-panel,
.chat-panel {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
}

.patients-panel__header {
  padding: 1.1rem 1rem 0.9rem;
  border-bottom: 1px solid #f1f5f9;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.patients-panel__title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.patients-panel__title {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 700;
  color: #071c2f;
}

.patients-panel__count {
  background: #ecfdf5;
  color: #0f766e;
  font-size: 0.75rem;
  font-weight: 700;
  padding: 0.15rem 0.55rem;
  border-radius: 999px;
}

.patients-panel__search {
  position: relative;
}

.patients-panel__search-icon {
  position: absolute;
  left: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  color: #94a3b8;
  font-size: 0.85rem;
  pointer-events: none;
}

.patients-panel__search-input {
  width: 100%;
  padding-left: 2.15rem;
  font-size: 0.85rem;
}

.patients-panel__empty {
  padding: 2rem 1.25rem;
  text-align: center;
  color: #64748b;
  font-size: 0.85rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
}

.patients-panel__empty-icon {
  font-size: 1.75rem;
  color: #94a3b8;
}

.patient-list {
  list-style: none;
  margin: 0;
  padding: 0.5rem;
  overflow-y: auto;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.patient-item {
  width: 100%;
  border: 1px solid transparent;
  background: transparent;
  border-radius: 10px;
  padding: 0.65rem 0.75rem;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  text-align: left;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

.patient-item:hover {
  background: #f8fafc;
}

.patient-item--active {
  background: #f0fdfa;
  border-color: #99f6e4;
}

.patient-item__info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}

.patient-item__name {
  font-size: 0.875rem;
  font-weight: 600;
  color: #0f172a;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.patient-item__meta {
  font-size: 0.75rem;
  color: #64748b;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.patient-item__arrow {
  color: #cbd5e1;
  font-size: 0.75rem;
}

.patient-item--active .patient-item__arrow {
  color: #0f766e;
}

.chat-panel__header {
  padding: 0.95rem 1.25rem;
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  background: #ffffff;
}

.chat-panel__patient {
  display: flex;
  align-items: center;
  gap: 0.8rem;
  min-width: 0;
}

.chat-panel__name {
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  color: #071c2f;
}

.chat-panel__meta {
  margin: 0.15rem 0 0;
  font-size: 0.78rem;
  color: #64748b;
}

.chat-panel__actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.messages-stream {
  flex: 1;
  overflow-y: auto;
  padding: 1.25rem;
  background: #f8fafc;
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.thread-state {
  margin: auto;
  text-align: center;
  color: #64748b;
  max-width: 340px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
}

.thread-state--full {
  padding: 2rem;
}

.thread-state__icon {
  font-size: 2rem;
  color: #94a3b8;
}

.thread-state__title {
  margin: 0;
  font-weight: 600;
  color: #1e293b;
}

.thread-state__hint {
  margin: 0;
  font-size: 0.85rem;
  color: #64748b;
}

.msg-wrapper {
  display: flex;
  width: 100%;
}

.msg-wrapper--outgoing {
  justify-content: flex-end;
}

.msg-wrapper--incoming {
  justify-content: flex-start;
}

.msg-wrapper--system {
  justify-content: center;
}

.system-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  background: #e2e8f0;
  color: #334155;
  font-size: 0.78rem;
  padding: 0.35rem 0.85rem;
  border-radius: 999px;
}

.system-pill__time {
  color: #64748b;
  font-size: 0.72rem;
}

.bubble {
  max-width: 72%;
  padding: 0.75rem 0.95rem;
  border-radius: 14px;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05);
}

.msg-wrapper--outgoing .bubble {
  background: #071c2f;
  color: #ffffff;
  border-bottom-right-radius: 4px;
}

.msg-wrapper--incoming .bubble {
  background: #ffffff;
  color: #0f172a;
  border: 1px solid #e2e8f0;
  border-bottom-left-radius: 4px;
}

.bubble__header {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  margin-bottom: 0.25rem;
}

.bubble__sender {
  font-size: 0.75rem;
  font-weight: 700;
}

.msg-wrapper--outgoing .bubble__sender {
  color: #99f6e4;
}

.msg-wrapper--incoming .bubble__sender {
  color: #0f766e;
}

.bubble__role {
  font-size: 0.68rem;
  opacity: 0.75;
}

.bubble__text {
  margin: 0;
  font-size: 0.9rem;
  line-height: 1.45;
  white-space: pre-wrap;
  word-break: break-word;
}

.bubble__footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 0.3rem;
}

.bubble__time {
  font-size: 0.68rem;
  opacity: 0.7;
}

.chat-input-bar {
  padding: 0.9rem 1.15rem;
  border-top: 1px solid #e2e8f0;
  background: #ffffff;
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.chat-input-bar__field {
  flex: 1;
}

@media (max-width: 900px) {
  .clinical-messages-page {
    grid-template-columns: minmax(0, 1fr);
    height: auto;
  }

  .patients-panel {
    max-height: 260px;
  }

  .chat-panel {
    min-height: 440px;
  }
}
</style>
