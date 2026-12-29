import { ROUTES } from '@/constants';
import { useAuth } from '@/hooks/useAuth';
import type { JSX } from 'react';
import { Navigate, Outlet } from 'react-router-dom';

export default function PrivateRoutes(): JSX.Element {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-gray-500">Checking session...</p>
      </div>
    );
  }

  return isAuthenticated ? <Outlet /> : <Navigate to={ROUTES.LOGIN} replace />;
}
