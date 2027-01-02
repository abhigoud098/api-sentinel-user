import { useEffect, useState } from 'react';
import {
  NavLink,
  Outlet,
  useNavigate,
  useLocation,
  useSearchParams,
  Link,
} from 'react-router-dom';
import {
  BadgeCheck,
  Bell,
  Bot,
  Calendar,
  Check,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  TriangleAlert,
  User,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useMonitorStore } from '@/stores/useMonitorStore';
import { ROUTES } from '@/constants';
import { getNavItemsForRole } from '@/constants/navigation.constant';
import Toast from '@/components/Base/Toast';

function getNavIcon(to: string) {
  switch (to) {
    case ROUTES.DASHBOARD:
      return LayoutDashboard;
    case ROUTES.MONITORS:
      return BadgeCheck;
    case ROUTES.INCIDENTS:
      return TriangleAlert;
    case ROUTES.AGENTS:
      return Bot;
    case ROUTES.NOTIFICATIONS:
      return Bell;
    case ROUTES.SETTINGS:
      return Settings;
    case ROUTES.USERS:
      return Users;
    case ROUTES.PROFILE:
    default:
      return User;
  }
}

const RANGE_OPTIONS = [
  { value: '1h', label: 'Last 1 Hour' },
  { value: '6h', label: 'Last 6 Hours' },
  { value: '24h', label: 'Last 24 Hours' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
] as const;

function getInitials(
  firstname?: string,
  lastname?: string,
  name?: string,
  email?: string
) {
  const first = firstname?.trim()?.[0];
  const last = lastname?.trim()?.[0];
  if (first && last) return `${first}${last}`.toUpperCase();
  if (first) return first.toUpperCase();
  const source = (name || email || 'U').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export default function DashboardLayout() {
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [rangeOpen, setRangeOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, userType, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const selectedRange = searchParams.get('range') || '24h';
  const activeRangeLabel =
    RANGE_OPTIONS.find((r) => r.value === selectedRange)?.label ??
    'Last 24 Hours';

  const notice = useMonitorStore((s) => s.notice);
  const navItems = getNavItemsForRole(userType);

  useEffect(() => {
    setOpen(false);
    setMenuOpen(false);
    setRangeOpen(false);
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
    if (!open && !menuOpen && !rangeOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setMenuOpen(false);
        setRangeOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, menuOpen, rangeOpen]);

  const segments = pathname.split('/').filter(Boolean);
  const pageTitle =
    navItems.find((i) => i.to === pathname)?.label ??
    (segments[0]
      ? segments[0].charAt(0).toUpperCase() + segments[0].slice(1)
      : 'Dashboard');

  const isMonitoring = /^\/monitors(?:\/new|\/\d+\/edit)?\/?$/.test(pathname);
  const isDashboard = pathname.replace(/\/+$/, '') === ROUTES.DASHBOARD;

  return (
    <div
      className={`flex min-h-screen bg-[#f4f5fc] text-[#11152c] ${
        isDashboard ? 'lg:h-screen lg:overflow-hidden' : ''
      }`}
      style={{
        colorScheme: 'light',
        fontFamily:
          '"Inter Variable", "Inter", system-ui, -apple-system, sans-serif',
      }}
    >
      {/* Mobile Overlay */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-[#11152c]/30 backdrop-blur-[1px] lg:hidden"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[224px] shrink-0 flex-col border-r border-[#e8ebf6] bg-[#fcfcff] px-3.5 py-4 transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        <div className="mb-5 flex items-center justify-between px-1.5">
          <Link
            to={userType === 'admin' ? ROUTES.USERS : ROUTES.DASHBOARD}
            className="flex items-center gap-2.5 no-underline hover:no-underline"
          >
            <img
              src="/sentinel.svg"
              alt=""
              width={34}
              height={34}
              className="shrink-0 rounded-[10px] shadow-[0_6px_14px_rgba(84,36,234,0.26)]"
            />
            <span className="flex flex-col leading-[1.15]">
              <span className="text-[16px] font-bold tracking-[-0.025em] text-[#11152c]">
                API Sentinel
              </span>
              <span className="text-[10px] font-medium text-[#505575]">
                API Monitoring Platform
              </span>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg p-1.5 text-[#505575] hover:bg-[#eef0fa] lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Primary" className="flex flex-1 flex-col gap-1">
          {navItems.map((item) => {
            const Icon = getNavIcon(item.to);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13.5px] font-medium no-underline transition hover:no-underline ${
                    isActive
                      ? 'bg-[linear-gradient(90deg,#ebe6ff_0%,#f1eefe_100%)] font-semibold text-[#5424ea]'
                      : 'text-[#3c4160] hover:bg-[#f0f1fa] hover:text-[#11152c]'
                  }`
                }
              >
                <Icon
                  className="h-[17px] w-[17px] shrink-0"
                  strokeWidth={1.9}
                />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header
          className={`mx-auto flex w-full max-w-[1360px] shrink-0 flex-wrap items-center justify-between gap-3 px-5 sm:px-7 lg:px-8 ${
            isDashboard ? 'pb-2 pt-3.5' : 'pb-3 pt-5'
          }`}
        >
          <div
            className={
              isMonitoring
                ? 'flex min-w-0 flex-1 items-center gap-2'
                : 'flex items-center gap-3'
            }
          >
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#e0e3f4] bg-white text-[#11152c] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            {isMonitoring ? (
              <div
                role="search"
                className="relative min-w-0 flex-1 max-w-[364px]"
              >
                <Search
                  aria-hidden
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#505575]"
                />
                <input
                  type="search"
                  aria-label="Search APIs and monitors"
                  placeholder="Search APIs, monitors, incidents..."
                  value={searchParams.get('q') ?? ''}
                  onChange={(e) => {
                    const next = new URLSearchParams(searchParams);
                    if (e.target.value) next.set('q', e.target.value);
                    else next.delete('q');
                    next.delete('page');
                    setSearchParams(next, { replace: true });
                  }}
                  className="h-8! w-full rounded-[9px]! border! border-[#dbdcf6]! bg-white/70! pr-2! pl-9! text-xs! text-[#30365e]! placeholder:text-[#505575] focus:border-violet-400!"
                />
              </div>
            ) : (
              <div>
                {isDashboard ? (
                  <>
                    <h1 className="text-[22px] font-extrabold leading-tight tracking-[-0.03em] text-[#11152c]">
                      Dashboard
                    </h1>
                    <p className="text-[12px] text-[#505575]">
                      Real-time health and performance of your APIs
                    </p>
                  </>
                ) : (
                  <nav
                    aria-label="Breadcrumb"
                    className="text-[12.5px] font-medium text-[#505575]"
                  >
                    <Link
                      to={
                        userType === 'admin' ? ROUTES.USERS : ROUTES.DASHBOARD
                      }
                      className="no-underline hover:text-[#7545ef] hover:no-underline"
                    >
                      API Sentinel
                    </Link>
                    {segments.map((seg, idx) => (
                      <span key={`${seg}-${idx}`} className="capitalize">
                        {' '}
                        / {seg}
                      </span>
                    ))}
                    <span className="sr-only">{pageTitle}</span>
                  </nav>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3.5">
            {isMonitoring && (
              <div className="border-r border-[#d5d7ef] pr-3 sm:pr-5">
                <Link
                  to={ROUTES.NOTIFICATIONS}
                  aria-label="Notifications"
                  className="relative grid size-8 place-items-center rounded-lg text-[#505575] hover:bg-white/70"
                >
                  <Bell size={19} aria-hidden />
                  <span
                    aria-hidden
                    className="absolute top-1 right-1 size-2 rounded-full border border-white bg-[#823aff]"
                  />
                </Link>
              </div>
            )}
            {isDashboard && (
              <div className="relative">
                <button
                  type="button"
                  aria-expanded={rangeOpen}
                  aria-haspopup="listbox"
                  onClick={() => {
                    setRangeOpen((r) => !r);
                    setMenuOpen(false);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#e4e7f4] bg-white px-3.5 py-2 text-[13px] font-medium text-[#11152c] shadow-[0_1px_3px_rgba(17,21,44,0.03)] transition hover:border-[#7545ef]/40"
                >
                  <Calendar className="h-4 w-4 text-[#505575]" />
                  <span>{activeRangeLabel}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-[#505575]" />
                </button>

                {rangeOpen && (
                  <div
                    role="listbox"
                    aria-label="Time range"
                    className="absolute right-0 z-30 mt-2 w-44 rounded-xl border border-[#e2e5f5] bg-white p-1.5 shadow-[0_14px_34px_-10px_rgba(17,21,44,0.18)]"
                  >
                    {RANGE_OPTIONS.map((option) => {
                      const active = option.value === selectedRange;
                      return (
                        <button
                          key={option.value}
                          role="option"
                          aria-selected={active}
                          type="button"
                          onClick={() => {
                            const next = new URLSearchParams(searchParams);
                            next.set('range', option.value);
                            setSearchParams(next, { replace: true });
                            setRangeOpen(false);
                          }}
                          className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] font-medium transition ${
                            active
                              ? 'bg-[#efeaff] text-[#5424ea]'
                              : 'text-[#11152c] hover:bg-[#f4f5fc]'
                          }`}
                        >
                          <span>{option.label}</span>
                          {active && <Check className="h-3.5 w-3.5" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="relative">
              <button
                type="button"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                onClick={() => {
                  setMenuOpen((m) => !m);
                  setRangeOpen(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-full py-0.5 pl-0.5 pr-1.5 transition hover:bg-white/80"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[linear-gradient(135deg,#8b5cf6_0%,#5424ea_100%)] text-[13px] font-bold text-white shadow-[0_6px_14px_rgba(117,69,239,0.28)]">
                  {getInitials(
                    user?.firstname,
                    user?.lastname,
                    user?.name,
                    user?.email
                  )}
                </span>
                <ChevronDown className="h-4 w-4 text-[#505575]" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 z-30 mt-2 w-48 rounded-xl border border-[#e2e5f5] bg-white p-1.5 shadow-[0_14px_34px_-10px_rgba(17,21,44,0.18)]"
                >
                  <div className="truncate border-b border-[#edf0f8] px-3 py-2 text-[12px] text-[#505575]">
                    {user?.firstname && user?.lastname
                      ? `${user.firstname} ${user.lastname}`
                      : user?.name || user?.email}
                  </div>
                  <Link
                    role="menuitem"
                    to={ROUTES.PROFILE}
                    className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-[13.5px] font-medium text-[#11152c] no-underline hover:bg-[#f2f3fb] hover:no-underline"
                    onClick={() => setMenuOpen(false)}
                  >
                    <User className="h-4 w-4 text-[#7545ef]" />
                    Profile
                  </Link>
                  <button
                    role="menuitem"
                    type="button"
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[13.5px] font-medium text-[#ef4444] hover:bg-[#fef2f2]"
                    onClick={async () => {
                      setMenuOpen(false);
                      await logout();
                      navigate(ROUTES.LOGIN, { replace: true });
                    }}
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main
          className={`mx-auto w-full max-w-[1360px] flex-1 min-h-0 px-5 sm:px-7 lg:px-8 ${
            isDashboard
              ? 'flex flex-col overflow-y-auto pb-3.5 pt-1 lg:overflow-hidden'
              : 'pb-10 pt-2'
          }`}
        >
          <Outlet />
        </main>
      </div>

      <Toast
        message={notice}
        tone="success"
        onDismiss={() => useMonitorStore.setState({ notice: '' })}
      />
    </div>
  );
}
