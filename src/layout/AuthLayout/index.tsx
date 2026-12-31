import { Navigate, Outlet } from 'react-router-dom';
import { Brand, Strip } from '@/components/Monitoring';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/constants';
export default function AuthLayout() {
  const { isAuthenticated, isLoading, userType } = useAuth();
  if (isLoading) return <p role="status">Checking session...</p>;
  if (isAuthenticated)
    return (
      <Navigate
        to={userType === 'admin' ? ROUTES.USERS : ROUTES.DASHBOARD}
        replace
      />
    );
  return (
    <main className="sentinel access">
      <section>
        <Brand />
        <div>
          <h1>See the minute an outage started, and the minute it ended.</h1>
          <Strip state="Down" count={56} />
          Each bar is one check. Taller means slower, red means failed.
        </div>
        <small>Sample data</small>
      </section>
      <div>
        <div className="accessForm">
          <Outlet />
        </div>
      </div>
    </main>
  );
}
