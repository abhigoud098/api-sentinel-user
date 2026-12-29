import { type JSX } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { ROUTES } from '@/constants';
import { useAuth } from '@/hooks/useAuth';

const NAV_ITEMS = [
  { label: 'Overview', to: ROUTES.DASHBOARD },
  { label: 'Monitors', to: ROUTES.MONITORS },
  { label: 'Incidents', to: ROUTES.INCIDENTS },
  { label: 'Notifications', to: ROUTES.NOTIFICATIONS },
  { label: 'Settings', to: ROUTES.SETTING },
];

export default function DashboardLayout(): JSX.Element {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.LOGIN, { replace: true });
  };

  return (
    <div className="flex min-h-screen bg-[#f6f8fb] text-[#111827]">
      {/* Dark Navy Sidebar */}
      <aside className="flex w-56 shrink-0 flex-col bg-[#0f1f33] px-3 py-5 text-white">
        <div className="mb-6 px-3 text-lg font-semibold tracking-tight">
          API Sentinel
        </div>

        <nav className="flex flex-1 flex-col gap-1">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#243d5e] text-white'
                    : 'text-[#cbd5e1] hover:bg-[#1a304d] hover:text-white'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <button
          type="button"
          onClick={handleLogout}
          className="mt-4 rounded-lg px-3 py-2 text-left text-sm font-medium text-[#cbd5e1] transition-colors hover:bg-[#1a304d] hover:text-white"
        >
          Log out
        </button>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto px-8 py-7">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
