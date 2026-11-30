const loginView = () => import('./views/login-view.vue');
const registerView = () => import('./views/register-view.vue');

const iamRoutes = [
    { path: 'sign-in', name: 'iam-sign-in', component: loginView, meta: { title: 'Iniciar Sesión', requiresAuth: false, guestOnly: true } },
    { path: 'sign-up', name: 'iam-sign-up', component: registerView, meta: { title: 'Registro Clínico', requiresAuth: false, guestOnly: true } }
];

export default iamRoutes;
