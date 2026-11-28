import { createRouter, createWebHistory } from "vue-router";
import Layout from "./shared/presentation/components/layout.vue";
import WorkshopLayout from "./workshop/presentation/components/workshop-layout.vue";
import PatientLayout from "./patient-portal/presentation/components/patient-layout.vue";
import Home from "./shared/presentation/views/home.vue";
import patientRoutes from "./patients/presentation/patient-routes.js";
import prescriptionRoutes from "./prescription/presentation/prescription-routes.js";
import monitoringRoutes from "./monitoring/presentation/monitoring-routes.js";
import workshopRoutes from "./workshop/presentation/workshop-routes.js";
import patientPortalRoutes from "./patient-portal/presentation/patient-routes.js";
import communicationRoutes from "./communication/presentation/communication-routes.js";
import analyticsRoutes from "./analytics/presentation/analytics-routes.js";
import billingRoutes from "./billing/presentation/billing-routes.js";
import iamRoutes from "./iam/presentation/iam-routes.js";
import { authenticationGuard } from "./iam/infrastructure/authentication.guard.js";
import { ROLES, VALID_ROLES } from "./iam/domain/roles.js";

const about = () => import('./shared/presentation/views/about.vue');
const pageNotFound = () => import('./shared/presentation/views/page-not-found.vue');
const loginView = () => import('./iam/presentation/views/login-view.vue');
const registerView = () => import('./iam/presentation/views/register-view.vue');
const accessDeniedView = () => import('./iam/presentation/views/access-denied-view.vue');
const accountManagementView = () => import('./iam/presentation/views/account-management-view.vue');

const RootRedirectPlaceholder = { render: () => null };

export const routes = [
    {
        path: '/',
        name: 'root',
        component: RootRedirectPlaceholder,
        meta: { title: 'Prothia', requiresAuth: false }
    },
    {
        path: '/select-role',
        redirect: '/'
    },
    {
        path: '/login',
        name: 'login',
        component: loginView,
        meta: { title: 'Iniciar Sesión', requiresAuth: false, guestOnly: true }
    },
    {
        path: '/register',
        name: 'register',
        component: registerView,
        meta: { title: 'Registro Clínico', requiresAuth: false, guestOnly: true }
    },
    {
        path: '/access-denied',
        name: 'access-denied',
        component: accessDeniedView,
        meta: { title: 'Acceso Denegado', requiresAuth: true, roles: VALID_ROLES }
    },
    {
        path: '/about',
        name: 'about',
        component: about,
        meta: { title: 'About', requiresAuth: false }
    },
    {
        path: '/iam',
        meta: { requiresAuth: false, guestOnly: true },
        children: iamRoutes
    },
    {
        path: '/technician',
        component: WorkshopLayout,
        meta: { requiresAuth: true, roles: [ROLES.TECHNICIAN] },
        children: workshopRoutes
    },
    {
        path: '/patient',
        component: PatientLayout,
        meta: { requiresAuth: true, roles: [ROLES.PATIENT] },
        children: patientPortalRoutes
    },
    {
        path: '/',
        component: Layout,
        meta: { requiresAuth: true, roles: [ROLES.CLINICAL_PROFESSIONAL], signOut: true },
        children: [
            {
                path: 'home',
                name: 'home',
                component: Home,
                meta: {
                    title: 'Home',
                    requiresAuth: true,
                    roles: [ROLES.CLINICAL_PROFESSIONAL],
                    headerAction: { label: 'shell.register-patient', to: '/patients/new' },
                    signOut: true
                }
            },
            {
                path: 'accounts',
                name: 'accounts',
                component: accountManagementView,
                meta: {
                    title: 'Gestión de Cuentas',
                    headerTitle: 'iam.accounts.title',
                    headerSubtitle: 'iam.accounts.subtitle',
                    requiresAuth: true,
                    roles: [ROLES.CLINICAL_PROFESSIONAL],
                    signOut: true
                }
            },
            {
                path: 'patients',
                name: 'patients',
                meta: { requiresAuth: true, roles: [ROLES.CLINICAL_PROFESSIONAL], signOut: true },
                children: patientRoutes
            },
            {
                path: 'prescriptions',
                name: 'prescriptions',
                meta: { requiresAuth: true, roles: [ROLES.CLINICAL_PROFESSIONAL], signOut: true },
                children: prescriptionRoutes
            },
            {
                path: 'alerts',
                name: 'alerts',
                meta: { requiresAuth: true, roles: [ROLES.CLINICAL_PROFESSIONAL], signOut: true },
                children: monitoringRoutes
            },
            {
                path: 'workshops',
                name: 'workshops',
                meta: { requiresAuth: true, roles: [ROLES.CLINICAL_PROFESSIONAL], signOut: true },
                children: communicationRoutes
            },
            {
                path: 'messages',
                name: 'clinical-messages',
                component: () => import('./communication/presentation/views/clinical-messages-view.vue'),
                meta: {
                    title: 'Mensajes de Pacientes',
                    headerTitleKey: 'clinicalMessages.headerTitle',
                    headerSubtitleKey: 'clinicalMessages.headerSubtitle',
                    headerTitle: 'Mensajes con Pacientes',
                    headerSubtitle: 'Consultas clínicas enviadas por tus pacientes asignados',
                    requiresAuth: true,
                    roles: [ROLES.CLINICAL_PROFESSIONAL],
                    signOut: true
                }
            },
            {
                path: 'reports',
                name: 'reports',
                meta: { requiresAuth: true, roles: [ROLES.CLINICAL_PROFESSIONAL], signOut: true },
                children: analyticsRoutes
            },
            {
                path: 'subscription',
                name: 'subscription',
                meta: { requiresAuth: true, roles: [ROLES.CLINICAL_PROFESSIONAL], signOut: true },
                children: billingRoutes
            }
        ]
    },
    {
        path: '/:pathMatch(.*)*',
        name: 'not-found',
        component: pageNotFound,
        meta: { title: 'Page Not Found', requiresAuth: false }
    }
];

const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes
});

router.beforeEach((to, from) => {
    const baseTitle = 'Prothia';
    const pageTitle = to.meta?.title || 'Portal';
    if (typeof document !== 'undefined') {
        document.title = `${baseTitle} - ${pageTitle}`;
    }
    return authenticationGuard(to, from);
});

export default router;
