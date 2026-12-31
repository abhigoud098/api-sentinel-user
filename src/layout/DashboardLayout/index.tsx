import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate, useLocation, Link } from 'react-router-dom';
import { Brand } from '@/components/Monitoring';
import { useAuth } from '@/hooks/useAuth';
import { useMonitorStore } from '@/stores/useMonitorStore';
import { useThemeStore } from '@/stores/useThemeStore';
import { ROUTES } from '@/constants';
import { getNavItemsForRole } from '@/constants/navigation.constant';
import Toast from '@/components/Base/Toast';

export default function DashboardLayout() {
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, userType, logout } = useAuth();
  const { theme, toggleTheme } = useThemeStore();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const notice = useMonitorStore((s) => s.notice);
  const navItems = getNavItemsForRole(userType);

  useEffect(() => {
    setOpen(false);
    setMenuOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(
      () => useMonitorStore.setState({ notice: '' }),
      3000
    );
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!open && !menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, menuOpen]);

  const segments = pathname.split('/').filter(Boolean);
  const pageTitle =
    navItems.find((i) => i.to === pathname)?.label ??
    (segments[0]
      ? segments[0].charAt(0).toUpperCase() + segments[0].slice(1)
      : 'Dashboard');

  return (
    <div className="sentinel shell">
      <aside className={`${open ? 'expanded' : ''} ${collapsed ? 'md:w-20' : ''}`}>
        <div className="between">
          {!collapsed && <Brand />}
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="btn tiny hidden md:inline-flex"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-pressed={collapsed}
              onClick={() => setCollapsed((c) => !c)}
            >
              {collapsed ? '»' : '«'}
            </button>
            <button
              type="button"
              className="btn tiny smallOnly"
              aria-expanded={open}
              aria-label="Toggle navigation menu"
              onClick={() => setOpen((o) => !o)}
            >
              {open ? 'Close' : 'Menu'}
            </button>
          </div>
        </div>

        <nav aria-label="Primary">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              title={collapsed ? item.label : undefined}
            >
              {collapsed ? item.label.slice(0, 1) : item.label}
            </NavLink>
          ))}
        </nav>

        <footer>
          {!collapsed && <strong>{user?.email}</strong>}
          <button
            type="button"
            onClick={async () => {
              await logout();
              navigate(ROUTES.LOGIN, { replace: true });
            }}
          >
            Sign out
          </button>
        </footer>
      </aside>

      <main className="workspace">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-3 dark:border-gray-800">
          <div>
            <nav aria-label="Breadcrumb" className="text-xs text-gray-500 dark:text-gray-400">
              <Link to={userType === 'admin' ? ROUTES.USERS : ROUTES.DASHBOARD}>
                API Sentinel
              </Link>
              {segments.map((seg, idx) => (
                <span key={`${seg}-${idx}`}> / {seg}</span>
              ))}
            </nav>
            <span className="sr-only">{pageTitle}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              className="btn tiny"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            >
              {theme === 'light' ? 'Dark mode' : 'Light mode'}
            </button>

            <div className="relative">
              <button
                type="button"
                className="btn tiny"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                onClick={() => setMenuOpen((m) => !m)}
              >
                {(user?.name || user?.email || 'U').slice(0, 1).toUpperCase()}
              </button>
              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-44 rounded-lg border border-gray-200 bg-white p-1 shadow-lg dark:border-gray-700 dark:bg-gray-900"
                >
                  <Link
                    role="menuitem"
                    to={ROUTES.PROFILE}
                    className="block rounded px-3 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-800"
                    onClick={() => setMenuOpen(false)}
                  >
                    Profile
                  </Link>
                  <button
                    role="menuitem"
                    type="button"
                    className="block w-full rounded px-3 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-800"
                    onClick={async () => {
                      setMenuOpen(false);
                      await logout();
                      navigate(ROUTES.LOGIN, { replace: true });
                    }}
                  >
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <Outlet />
      </main>

      <Toast
        message={notice}
        tone="success"
        onDismiss={() => useMonitorStore.setState({ notice: '' })}
      />
    </div>
  );
}
