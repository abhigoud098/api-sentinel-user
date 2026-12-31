import { envConfig } from '@/config/env.config';
import { useState, type JSX } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import DynamicForm from '@/components/Form';
import { loginFormConfig } from '@/config';
import { ROUTES } from '@/constants';
import { authLoginApi } from '@/api/auth.api';
import { useAuth } from '@/hooks/useAuth';
import { ApiError } from '@/utils/api-error.utils';
import type { ILoginFormSubmitData } from '@/interface';

function resolveRedirect(from: unknown, role: string): string {
  const defaultPath = role === 'admin' ? ROUTES.USERS : ROUTES.DASHBOARD;
  if (typeof from !== 'string' || !from.startsWith('/') || from.startsWith('//')) {
    return defaultPath;
  }
  if (role === 'admin' && from !== ROUTES.USERS && from !== ROUTES.PROFILE) {
    return ROUTES.USERS;
  }
  if (role !== 'admin' && from === ROUTES.USERS) {
    return ROUTES.DASHBOARD;
  }
  return from;
}

export default function Login(): JSX.Element {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (data: ILoginFormSubmitData) => {
    setError(null);
    let res;
    try {
      res = await authLoginApi({
        email: data.email,
        password: data.password,
      });
    } catch (err) {
      if (err instanceof ApiError && err.type === 'cancelled') return;
      if (err instanceof ApiError && err.statusCode === 429) {
        setError('Too many sign-in attempts. Please wait a moment and try again.');
        return;
      }
      if (
        err instanceof ApiError &&
        (err.statusCode === 401 || err.statusCode === 400)
      ) {
        setError('Email or password is incorrect.');
        return;
      }
      setError(
        err instanceof Error
          ? err.message
          : 'Login failed. Please check your credentials.'
      );
      return;
    }

    if (!(await login(res.type))) {
      setError('Could not verify your session. Please sign in again.');
      return;
    }
    const from = (location.state as { from?: unknown } | null)?.from;
    navigate(resolveRedirect(from, res.type), { replace: true });
  };

  return (
    <>
      <h1>Sign in</h1>
      <p>Check on your monitors and incidents.</p>
      {error && (
        <div role="alert" className="alert">
          {error}
        </div>
      )}
      <DynamicForm
        fields={loginFormConfig}
        onSubmit={handleSubmit}
        button={{ variant: 'primary', label: 'Sign in' }}
      />
      {location.search === '?google=failed' && (
        <p role="alert">
          Google sign-in could not be verified. Please sign in with your email.
        </p>
      )}
      <button
        type="button"
        className="btn w-full mt-4"
        onClick={() => {
          sessionStorage.setItem('google-return', '1');
          window.location.assign(envConfig.apiBaseUrl + '/auth/google');
        }}
      >
        Continue with Google
      </button>
      <footer>
        New here? <Link to={ROUTES.SIGNUP}>Create account</Link>
      </footer>
      <Link className="recover" to={ROUTES.FORGOT_PASSWORD}>
        Forgot password?
      </Link>
    </>
  );
}
