import { useState, type JSX } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { envConfig } from '@/config/env.config';
import { ROUTES } from '@/constants';
import { authLoginApi } from '@/api/auth.api';
import { useAuth } from '@/hooks/useAuth';
import { ApiError } from '@/utils/api-error.utils';

interface LoginFormValues {
  email: string;
  password: string;
}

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

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.11A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.3a7.18 7.18 0 0 1 0-4.6V6.59H1.28a12 12 0 0 0 0 10.82l4-3.11Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.59l4 3.11c.95-2.84 3.6-4.95 6.72-4.95Z"
      />
    </svg>
  );
}

const INPUT_CLASS =
  'h-[46px] w-full rounded-xl border border-[#dce0f2] bg-[#f8f8fc] pl-11 pr-4 text-[14px] text-[#11152c] placeholder:text-[#868cae] transition focus:border-[#7545ef] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#7545ef]/15';

export default function Login(): JSX.Element {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    defaultValues: { email: '', password: '' },
    mode: 'onBlur',
  });

  const onSubmit = async (data: LoginFormValues) => {
    setError(null);
    let res;
    try {
      res = await authLoginApi({
        email: data.email.trim().toLowerCase(),
        password: data.password,
      });
    } catch (err) {
      if (err instanceof ApiError && err.type === 'cancelled') return;
      if (err instanceof ApiError && err.statusCode === 429) {
        setError(
          err.retryAfter
            ? `Too many sign-in attempts. Please try again in ${err.retryAfter}s.`
            : 'Too many sign-in attempts. Please wait a minute and try again.'
        );
        return;
      }
      if (
        err instanceof ApiError &&
        (err.statusCode === 401 || err.statusCode === 400)
      ) {
        setError('Email or password is incorrect.');
        return;
      }
      if (err instanceof ApiError && err.statusCode === 500) {
        setError('Unable to sign in. Your account may be blocked.');
        return;
      }
      if (err instanceof ApiError && err.statusCode === 503) {
        setError('Service temporarily unavailable. Please try again shortly.');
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
    <div>
      <div className="text-center">
        <h1 className="text-[28px] font-extrabold leading-[1.18] tracking-[-0.03em] text-[#11152c] sm:text-[31px]">
          Welcome back to
          <br />
          API Sentinel
        </h1>
        <p className="mt-2.5 text-[14px] text-[#505575]">
          Log in to monitor, secure, and manage your APIs.
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="mt-7 space-y-4"
      >
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[13px] text-[#dc2626]"
          >
            {error}
          </div>
        )}
        {location.search === '?google=failed' && (
          <div
            role="alert"
            className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[13px] text-[#dc2626]"
          >
            Google sign-in could not be verified. Please sign in with your
            email.
          </div>
        )}

        <div>
          <label
            htmlFor="login-email"
            className="mb-1.5 block text-[13px] font-semibold text-[#1c2038]"
          >
            Work email
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#6f7598]" />
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              aria-invalid={!!errors.email}
              className={INPUT_CLASS}
              {...register('email', {
                required: 'Email is required.',
                pattern: {
                  value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                  message: 'Enter a valid email address.',
                },
              })}
            />
          </div>
          {errors.email && (
            <small role="alert" className="mt-1 block text-[12px] text-[#ef4444]">
              {errors.email.message}
            </small>
          )}
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="mb-1.5 block text-[13px] font-semibold text-[#1c2038]"
          >
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#6f7598]" />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              aria-invalid={!!errors.password}
              className={`${INPUT_CLASS} pr-11`}
              {...register('password', {
                required: 'Password is required.',
              })}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6f7598] transition hover:text-[#11152c]"
            >
              {showPassword ? (
                <Eye className="h-[18px] w-[18px]" />
              ) : (
                <EyeOff className="h-[18px] w-[18px]" />
              )}
            </button>
          </div>
          {errors.password && (
            <small role="alert" className="mt-1 block text-[12px] text-[#ef4444]">
              {errors.password.message}
            </small>
          )}
          <div className="mt-2.5 text-right">
            <Link
              to={ROUTES.FORGOT_PASSWORD}
              className="text-[13px] font-semibold text-[#5424ea] no-underline hover:text-[#7545ef] hover:no-underline"
            >
              Forgot password?
            </Link>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,#8b5cf6_0%,#7545ef_50%,#5424ea_100%)] text-[15px] font-semibold text-white shadow-[0_10px_22px_rgba(117,69,239,0.3)] transition hover:brightness-105 disabled:opacity-60"
        >
          {isSubmitting ? 'Logging in...' : 'Log in'}
          {!isSubmitting && <ArrowRight className="h-4 w-4" />}
        </button>

        <div className="flex items-center gap-3 py-1">
          <span className="h-px flex-1 bg-[#e5e8f5]" />
          <span className="text-[12.5px] font-medium text-[#505575]">or</span>
          <span className="h-px flex-1 bg-[#e5e8f5]" />
        </div>

        <button
          type="button"
          onClick={() => {
            sessionStorage.setItem('google-return', '1');
            window.location.assign(envConfig.apiBaseUrl + '/auth/google');
          }}
          className="flex h-[48px] w-full items-center justify-center gap-2.5 rounded-xl border border-[#dce0f2] bg-[#f8f8fc] text-[14.5px] font-semibold text-[#11152c] shadow-[0_1px_2px_rgba(17,21,44,0.03)] transition hover:border-[#c9cef0] hover:bg-white"
        >
          <GoogleIcon />
          Continue with Google
        </button>
      </form>

      <p className="mt-6 text-center text-[13.5px] text-[#505575]">
        Don&apos;t have an account?{' '}
        <Link
          to={ROUTES.SIGNUP}
          className="font-semibold text-[#5424ea] no-underline hover:text-[#7545ef] hover:no-underline"
        >
          Sign up
        </Link>
      </p>
    </div>
  );
}
