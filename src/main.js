import { createApp } from 'vue';
import './style.css';
import App from './app.vue';
import i18n from "./i18n.js";
import PrimeVue from 'primevue/config';
import Material from '@primeuix/themes/material';
import 'primeflex/primeflex.css';
import 'primeicons/primeicons.css';
import Tooltip from 'primevue/tooltip';
import {
    Button,
    Card,
    Checkbox,
    Column,
    ConfirmationService,
    ConfirmDialog,
    DataTable,
    Dialog,
    DialogService,
    Drawer,
    FileUpload,
    FloatLabel,
    IconField,
    InputIcon,
    InputNumber,
    InputText,
    Menu,
    ProgressBar,
    Rating,
    Row,
    Select,
    SelectButton,
    Tag,
    Toast,
    Textarea,
    ToastService,
    Toolbar
} from "primevue";
import router from "./router.js";
import pinia from "./pinia.js";
import useIamStore from "./iam/application/iam.store.js";
import { configureHttpAuthHandlers } from "./iam/infrastructure/iam.interceptor.js";

const primeUiLicenseKey = import.meta.env.VITE_PRIME_UI_LICENSE_KEY;

const app = createApp(App);

app
    .use(i18n)
    .use(PrimeVue, { theme: { preset: Material }, ripple: true, license: primeUiLicenseKey })
    .use(ConfirmationService)
    .use(DialogService)
    .use(ToastService)
    .component('pv-button',         Button)
    .component('pv-card',           Card)
    .component('pv-column',         Column)
    .component('pv-confirm-dialog', ConfirmDialog)
    .component('pv-checkbox',       Checkbox)
    .component('pv-data-table',     DataTable)
    .component('pv-dialog',         Dialog)
    .component('pv-select',         Select)
    .component('pv-select-button',  SelectButton)
    .component('pv-file-upload',    FileUpload)
    .component('pv-float-label',    FloatLabel)
    .component('pv-icon-field',     IconField)
    .component('pv-input-icon',     InputIcon)
    .component('pv-input-text',     InputText)
    .component('pv-input-number',   InputNumber)
    .component('pv-menu',           Menu)
    .component('pv-progress-bar',   ProgressBar)
    .component('pv-rating',         Rating)
    .component('pv-row',            Row)
    .component('pv-drawer',         Drawer)
    .component('pv-tag',            Tag)
    .component('pv-textarea',       Textarea)
    .component('pv-toolbar',        Toolbar)
    .component('pv-toast',          Toast)
    .directive('tooltip',           Tooltip)
    .use(pinia);

const iamStore = useIamStore(pinia);
iamStore.initializeSession();
iamStore.registerNavigationHandler((path) => {
    if (router.currentRoute.value.path !== path) {
        router.push(path);
    }
});

configureHttpAuthHandlers({
    onUnauthorized: () => {
        iamStore.signOut(router);
    },
    onForbidden: (error) => {
        const message = error?.userMessage || i18n.global.t('iam.errors.forbidden');
        app.config.globalProperties.$toast?.add({
            severity: 'error',
            summary: i18n.global.t('iam.accessDenied.title'),
            detail: message,
            life: 4000
        });
    }
});

app.use(router).mount('#app');
