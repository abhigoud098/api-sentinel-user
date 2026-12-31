import { ROUTES } from '@/constants';
import { useAuth } from '@/hooks/useAuth';
import type { JSX } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';

export default function PrivateRoutes(): JSX.Element {
  const { pathname, search } = useLocation();
  const { userType, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-gray-500">Checking session...</p>
      </div>
    );
  }

  if (
    isAuthenticated &&
    userType === 'admin' &&
    pathname !== ROUTES.USERS &&
    pathname !== ROUTES.PROFILE
  )
    return <Navigate to={ROUTES.USERS} replace />;
  if (isAuthenticated && userType !== 'admin' && pathname === ROUTES.USERS)
    return <Navigate to={ROUTES.DASHBOARD} replace />;
  return isAuthenticated ? (
    <Outlet />
  ) : (
    <Navigate
      to={ROUTES.LOGIN}
      replace
      state={{ from: `${pathname}${search}` }}
    />
  );
}
