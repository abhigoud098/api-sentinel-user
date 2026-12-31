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
  { to: ROUTES.MONITORS, label: 'Monitors', enabled: true },
  { to: ROUTES.INCIDENTS, label: 'Incidents', enabled: false },
  { to: ROUTES.ANALYTICS, label: 'Analytics', enabled: false },
  { to: ROUTES.STATUS_PAGES, label: 'Status Pages', enabled: false },
  { to: ROUTES.NOTIFICATIONS, label: 'Notifications', enabled: false },
  { to: ROUTES.SETTINGS, label: 'Settings', enabled: true },
  { to: ROUTES.PROFILE, label: 'Profile', enabled: true },
];

export function getNavItemsForRole(userType: string | null): NavItem[] {
  if (userType === 'admin') {
    return SIDEBAR_NAV_ITEMS.filter(
      (item) =>
        item.enabled && (item.to === ROUTES.USERS || item.to === ROUTES.PROFILE)
    );
  }
  return SIDEBAR_NAV_ITEMS.filter((item) => item.enabled && !item.adminOnly);
}
