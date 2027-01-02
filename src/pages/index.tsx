import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ROUTES } from '../constants';
import AuthLayout from '../layout/AuthLayout';
import MainLayout from '../layout/MainLayout';
import DashboardLayout from '../layout/DashboardLayout';
import PrivateRoutes from './Private';

const StatusPage = lazy(() => import('./Public/StatusPage'));
const MonitorForm = lazy(() => import('./Private/MonitorForm'));
const Login = lazy(() => import('./Auth/Login'));
const Signup = lazy(() => import('./Auth/Signup'));
const ForgotPassword = lazy(() => import('./Auth/ForgotPassword'));
const Dashboard = lazy(() => import('./Private/Dashboard'));
const Monitors = lazy(() => import('./Private/Monitors'));
const MonitorDetail = lazy(() => import('./Private/MonitorDetail'));
const Incidents = lazy(() => import('./Private/Incidents'));
const IncidentDetail = lazy(() => import('./Private/IncidentDetail'));
const Notifications = lazy(() => import('./Private/Notifications'));
const Agents = lazy(() => import('./Private/Agents'));
const NotFound = lazy(() => import('./Public/NotFound'));
const Profile = lazy(() => import('./Private/Profile'));
const Setting = lazy(() => import('./Private/Setting'));
const Landing = lazy(() => import('./Public/Landing'));
const About = lazy(() => import('./Public/About'));
const PrivacyPolicy = lazy(() => import('./Public/PrivacyPolicy'));
const TermsAndCondition = lazy(() => import('./Public/TermsAndCondition'));
const ContactUs = lazy(() => import('./Public/ContactUs'));
const Users = lazy(() => import('./Private/Users'));

export default function Pages() {
  return (
    <Suspense
      fallback={
        <div
          className="flex min-h-screen items-center justify-center text-sm"
          style={{
            backgroundColor: 'var(--color-background)',
            color: 'var(--color-text)',
          }}
        >
          Loading...
        </div>
      }
    >
      <Routes>
        {/* Landing Page (standalone SaaS layout, isolated from legacy .sentinel CSS) */}
        <Route path={ROUTES.LANDING} element={<Landing />} />

        {/* Public Routes */}
        <Route element={<MainLayout />}>
          <Route path={ROUTES.STATUS} element={<StatusPage />} />
          <Route path={ROUTES.ABOUT} element={<About />} />
          <Route path={ROUTES.CONTACT_US} element={<ContactUs />} />
          <Route path={ROUTES.PRIVACY_POLICY} element={<PrivacyPolicy />} />
          <Route
            path={ROUTES.TERMS_CONDITION}
            element={<TermsAndCondition />}
          />
        </Route>

        {/* Auth Routes */}
        <Route element={<AuthLayout />}>
          <Route path={ROUTES.LOGIN} element={<Login />} />
          <Route path={ROUTES.SIGNUP} element={<Signup />} />
          <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPassword />} />
        </Route>

        {/* Private Routes */}
        <Route element={<PrivateRoutes />}>
          {/* Dashboard Routes */}
          <Route element={<DashboardLayout />}>
            <Route path={ROUTES.NEW_MONITOR} element={<MonitorForm />} />
            <Route path={ROUTES.EDIT_MONITOR} element={<MonitorForm />} />
            <Route path={ROUTES.DASHBOARD} element={<Dashboard />} />
            <Route path={ROUTES.MONITORS} element={<Monitors />} />
            <Route path={ROUTES.MONITOR_DETAIL} element={<MonitorDetail />} />
            <Route path={ROUTES.INCIDENTS} element={<Incidents />} />
            <Route path={ROUTES.INCIDENT_DETAIL} element={<IncidentDetail />} />
            <Route path={ROUTES.NOTIFICATIONS} element={<Notifications />} />
            <Route path={ROUTES.AGENTS} element={<Agents />} />
            <Route
              path={ROUTES.SETTING}
              element={<Navigate to={ROUTES.SETTINGS} replace />}
            />
            <Route path={ROUTES.SETTINGS} element={<Setting />} />
            <Route path={ROUTES.PROFILE} element={<Profile />} />
            <Route path={ROUTES.USERS} element={<Users />} />
          </Route>
        </Route>

        {/* Always keep at last */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
