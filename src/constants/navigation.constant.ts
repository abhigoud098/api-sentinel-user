import { ROUTES } from './routes.constant';

export interface NavItem {
  to: string;
  label: string;
  enabled: boolean;
  adminOnly?: boolean;
}

export const SIDEBAR_NAV_ITEMS: NavItem[] = [
  { to: ROUTES.USERS, label: 'Users', enabled: true, adminOnly: true },
  { to: ROUTES.DASHBOARD, label: 'Dashboard', enabled: true },
  { to: ROUTES.MONITORS, label: 'Monitoring', enabled: true },
  { to: ROUTES.INCIDENTS, label: 'Incidents', enabled: true },
  { to: ROUTES.AGENTS, label: 'AI Agent', enabled: true },
  { to: ROUTES.NOTIFICATIONS, label: 'Alerts', enabled: true },
  { to: ROUTES.SETTINGS, label: 'Settings', enabled: true },
  { to: ROUTES.PROFILE, label: 'Profile', enabled: false },
];

export function getNavItemsForRole(userType: string | null): NavItem[] {
  if (userType === 'admin') {
    return SIDEBAR_NAV_ITEMS.filter(
      (item) => item.to === ROUTES.USERS || item.to === ROUTES.PROFILE
    );
  }
  return SIDEBAR_NAV_ITEMS.filter((item) => item.enabled && !item.adminOnly);
}
