import { useEffect, useState, type JSX } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { authSendCodeApi, authSignupApi } from '@/api/auth.api';
import { ApiError } from '@/utils/api-error.utils';
import { envConfig } from '@/config/env.config';
import { ROUTES } from '@/constants';
import { useAuth } from '@/hooks/useAuth';

interface SignupFormValues {
  email: string;
  password: string;
  confirmPassword: string;
  firstname: string;
  lastname: string;
  country: string;
  emailVerificationCode: string;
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

function extractOtpRetryHint(meta: unknown): string | null {
  if (
    typeof meta === 'object' &&
    meta !== null &&
    'email' in meta &&
    typeof (meta as { email?: unknown }).email === 'object' &&
    (meta as { email?: unknown }).email !== null
  ) {
    const emailMeta = (meta as { email: { retries?: number; maxRetries?: number } }).email;
    if (
      typeof emailMeta.retries === 'number' &&
      typeof emailMeta.maxRetries === 'number'
    ) {
      const left = Math.max(0, emailMeta.maxRetries - emailMeta.retries);
      return left === 0
        ? 'No verification attempts remaining. Please try again later.'
        : `${left} verification ${left === 1 ? 'attempt' : 'attempts'} remaining.`;
    }
  }
  return null;
}

const INPUT_CLASS =
  'h-[46px] w-full rounded-xl border border-[#dce0f2] bg-[#f8f8fc] pl-11 pr-4 text-[14px] text-[#11152c] placeholder:text-[#868cae] transition focus:border-[#7545ef] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#7545ef]/15';

export default function Signup(): JSX.Element {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [step, setStep] = useState<'credentials' | 'send-code' | 'register'>(
    'credentials'
  );
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [duplicateEmail, setDuplicateEmail] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [attemptsLeft, setAttemptsLeft] = useState<number | null>(null);

  const {
    register,
    handleSubmit,
    getValues,
    watch,
    setValue,
    formState: { errors },
  } = useForm<SignupFormValues>({
    defaultValues: {
      email: '',
      password: '',
      confirmPassword: '',
      firstname: '',
      lastname: '',
      country: 'IN',
      emailVerificationCode: '',
    },
    mode: 'onBlur',
  });

  const passwordValue = watch('password');

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const sendCode = async () => {
    const email = getValues('email').trim().toLowerCase();
    setError(null);
    setDuplicateEmail(false);
    setMessage(null);
    setSubmitting(true);

    try {
      const res = await authSendCodeApi({ email, type: 'register' });
      const meta = res.email;
      const waitSeconds =
        meta?.timeout && meta.timeout > 0
          ? meta.timeout > 1000
            ? Math.ceil(meta.timeout / 1000)
            : meta.timeout
          : 120;
      setCooldown(waitSeconds);
      if (meta && typeof meta.maxAttempt === 'number') {
        setAttemptsLeft(Math.max(0, meta.maxAttempt - meta.attempt));
      }
      setMessage('Verification code sent. Please check your email.');
      setStep('register');
    } catch (err) {
      if (err instanceof ApiError && err.type === 'cancelled') return;
      if (err instanceof ApiError && err.statusCode === 409) {
        setDuplicateEmail(true);
        setStep('credentials');
        setError('An account with this email already exists.');
      } else if (err instanceof ApiError && err.statusCode === 429) {
        setError(
          err.retryAfter
            ? `Too many requests. Please wait ${err.retryAfter}s and try again.`
            : 'Too many requests. Please wait a minute and try again.'
        );
      } else if (err instanceof ApiError && err.statusCode === 503) {
        setError('Service temporarily unavailable. Please try again shortly.');
      } else if (err instanceof ApiError && err.statusCode === 500) {
        setError(
          'Could not send a verification code right now. If you recently requested one, please wait 2 minutes before resending.'
        );
      } else {
        setError(
          err instanceof Error
            ? err.message
            : 'Failed to send verification code.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const onSubmit = async (values: SignupFormValues) => {
    if (step === 'credentials') {
      setError(null);
      setDuplicateEmail(false);
      setStep('send-code');
      return;
    }
    if (step === 'send-code') {
      await sendCode();
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const res = await authSignupApi({
        firstname: values.firstname.trim(),
        lastname: values.lastname.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
        country: values.country.trim().toUpperCase(),
        emailVerificationCode: values.emailVerificationCode.trim(),
      });
      if (res.type === 'admin') {
        setError('Please sign in through the admin app.');
        return;
      }
      if (!(await login(res.type))) {
        setError('Could not verify your session. Please sign in again.');
        return;
      }
      navigate(ROUTES.DASHBOARD, { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.type === 'cancelled') return;
      if (err instanceof ApiError && err.statusCode === 409) {
        setDuplicateEmail(true);
        setError('An account with this email already exists.');
      } else if (err instanceof ApiError && err.statusCode === 422) {
        const hint = extractOtpRetryHint(err.meta);
        setError(
          hint
            ? `Invalid verification code. ${hint}`
            : 'Invalid verification code. Please check and try again.'
        );
      } else if (err instanceof ApiError && err.statusCode === 429) {
        setError(
          err.retryAfter
            ? `Too many attempts. Please wait ${err.retryAfter}s and try again.`
            : 'Too many attempts. Please wait a minute and try again.'
        );
      } else if (err instanceof ApiError && err.statusCode === 503) {
        setError('Service temporarily unavailable. Please try again shortly.');
      } else if (err instanceof ApiError && err.statusCode === 500) {
        setError(
          'Could not complete registration. Your code may be expired, blocked, or missing. Request a new code and try again.'
        );
      } else {
        setError(err instanceof Error ? err.message : 'Registration failed.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <h1 className="text-[28px] font-extrabold leading-[1.18] tracking-[-0.03em] text-[#11152c] sm:text-[30px]">
        Create your API Sentinel account
      </h1>
      <p className="mt-2 text-[14px] text-[#505575]">
        Get started in minutes and keep your APIs secure.
      </p>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="mt-7 space-y-4"
      >
        {message && (
          <p
            role="status"
            className="rounded-xl border border-[#bbf7d0] bg-[#f0fdf4] px-3.5 py-2.5 text-[13px] font-medium text-[#15803d]"
          >
            {message}
          </p>
        )}
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[13px] text-[#dc2626]"
          >
            {error}{' '}
            {duplicateEmail && (
              <Link
                to={ROUTES.LOGIN}
                className="font-semibold text-[#7545ef] underline"
              >
                Log in
              </Link>
            )}
          </div>
        )}

        {step === 'credentials' && (
          <>
            <div>
              <label
                htmlFor="signup-email"
                className="mb-1.5 block text-[13px] font-semibold text-[#1c2038]"
              >
                Work email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#6f7598]" />
                <input
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@company.com"
                  aria-invalid={!!errors.email || duplicateEmail}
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
                htmlFor="signup-password"
                className="mb-1.5 block text-[13px] font-semibold text-[#1c2038]"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#6f7598]" />
                <input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Create a strong password"
                  aria-invalid={!!errors.password}
                  className={`${INPUT_CLASS} pr-11`}
                  {...register('password', {
                    required: 'Password is required.',
                    minLength: {
                      value: 8,
                      message: 'Use at least 8 characters.',
                    },
                    pattern: {
                      value:
                        /^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[^A-Za-z0-9\s]).{8,}$/,
                      message:
                        'Include uppercase, lowercase, a number and a symbol.',
                    },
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
            </div>

            <div>
              <label
                htmlFor="signup-confirm-password"
                className="mb-1.5 block text-[13px] font-semibold text-[#1c2038]"
              >
                Confirm password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#6f7598]" />
                <input
                  id="signup-confirm-password"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  aria-invalid={!!errors.confirmPassword}
                  className={`${INPUT_CLASS} pr-11`}
                  {...register('confirmPassword', {
                    required: 'Please confirm your password.',
                    validate: (val) =>
                      val === passwordValue || 'Passwords do not match.',
                  })}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  aria-label={
                    showConfirm
                      ? 'Hide confirm password'
                      : 'Show confirm password'
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6f7598] transition hover:text-[#11152c]"
                >
                  {showConfirm ? (
                    <Eye className="h-[18px] w-[18px]" />
                  ) : (
                    <EyeOff className="h-[18px] w-[18px]" />
                  )}
                </button>
              </div>
              {errors.confirmPassword && (
                <small role="alert" className="mt-1 block text-[12px] text-[#ef4444]">
                  {errors.confirmPassword.message}
                </small>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 h-[48px] w-full rounded-xl bg-[linear-gradient(135deg,#8b5cf6_0%,#7545ef_50%,#5424ea_100%)] text-[15px] font-semibold text-white shadow-[0_10px_22px_rgba(117,69,239,0.3)] transition hover:brightness-105 disabled:opacity-60"
            >
              Sign up
            </button>

            <div className="flex items-center gap-3 py-1">
              <span className="h-px flex-1 bg-[#e5e8f5]" />
              <span className="text-[12.5px] font-medium text-[#505575]">
                or
              </span>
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
          </>
        )}

        {step === 'send-code' && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="signup-firstname"
                  className="mb-1.5 block text-[13px] font-semibold text-[#1c2038]"
                >
                  First name
                </label>
                <input
                  id="signup-firstname"
                  autoComplete="given-name"
                  placeholder="Alex"
                  aria-invalid={!!errors.firstname}
                  className="h-[46px] w-full rounded-xl border border-[#dce0f2] bg-[#f8f8fc] px-3.5 text-[14px] text-[#11152c] placeholder:text-[#868cae] focus:border-[#7545ef] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#7545ef]/15"
                  {...register('firstname', {
                    required: 'First name is required.',
                    validate: (v) =>
                      v.trim().length > 0 || 'First name is required.',
                  })}
                />
                {errors.firstname && (
                  <small role="alert" className="mt-1 block text-[12px] text-[#ef4444]">
                    {errors.firstname.message}
                  </small>
                )}
              </div>
              <div>
                <label
                  htmlFor="signup-lastname"
                  className="mb-1.5 block text-[13px] font-semibold text-[#1c2038]"
                >
                  Last name
                </label>
                <input
                  id="signup-lastname"
                  autoComplete="family-name"
                  placeholder="Gouda"
                  aria-invalid={!!errors.lastname}
                  className="h-[46px] w-full rounded-xl border border-[#dce0f2] bg-[#f8f8fc] px-3.5 text-[14px] text-[#11152c] placeholder:text-[#868cae] focus:border-[#7545ef] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#7545ef]/15"
                  {...register('lastname', {
                    required: 'Last name is required.',
                    validate: (v) =>
                      v.trim().length > 0 || 'Last name is required.',
                  })}
                />
                {errors.lastname && (
                  <small role="alert" className="mt-1 block text-[12px] text-[#ef4444]">
                    {errors.lastname.message}
                  </small>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="signup-country"
                className="mb-1.5 block text-[13px] font-semibold text-[#1c2038]"
              >
                Country code
              </label>
              <input
                id="signup-country"
                maxLength={2}
                placeholder="IN"
                aria-invalid={!!errors.country}
                className="h-[46px] w-full rounded-xl border border-[#dce0f2] bg-[#f8f8fc] px-3.5 text-[14px] text-[#11152c] placeholder:text-[#868cae] focus:border-[#7545ef] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#7545ef]/15"
                {...register('country', {
                  required: 'Country code is required.',
                  pattern: {
                    value: /^[A-Za-z]{2}$/,
                    message: 'Use a two-letter country code (e.g. IN, US).',
                  },
                  onChange: (e) => {
                    setValue('country', String(e.target.value).toUpperCase());
                  },
                })}
              />
              {errors.country && (
                <small role="alert" className="mt-1 block text-[12px] text-[#ef4444]">
                  {errors.country.message}
                </small>
              )}
            </div>

            <div className="flex gap-3 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setError(null);
                  setStep('credentials');
                }}
                className="h-[46px] w-1/3 rounded-xl border border-[#dce0f2] bg-[#f8f8fc] text-[14px] font-semibold text-[#11152c] transition hover:bg-white disabled:opacity-60"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="h-[46px] flex-1 rounded-xl bg-[linear-gradient(135deg,#8b5cf6_0%,#7545ef_50%,#5424ea_100%)] text-[14.5px] font-semibold text-white shadow-[0_10px_22px_rgba(117,69,239,0.3)] transition hover:brightness-105 disabled:opacity-60"
              >
                {submitting ? 'Sending...' : 'Send code'}
              </button>
            </div>
          </>
        )}

        {step === 'register' && (
          <>
            <div>
              <label
                htmlFor="signup-code"
                className="mb-1.5 block text-[13px] font-semibold text-[#1c2038]"
              >
                Email verification code
              </label>
              {import.meta.env.DEV && (
                <p className="mb-1.5 text-[11.5px] text-[#666c8e]">
                  Dev environment code: <code>000000</code>
                </p>
              )}
              <input
                id="signup-code"
                inputMode="numeric"
                maxLength={6}
                autoComplete="one-time-code"
                placeholder="123456"
                aria-invalid={!!errors.emailVerificationCode}
                className="h-[46px] w-full rounded-xl border border-[#dce0f2] bg-[#f8f8fc] px-3.5 text-center text-[18px] font-semibold tracking-[0.25em] text-[#11152c] placeholder:tracking-normal placeholder:text-[#868cae] focus:border-[#7545ef] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#7545ef]/15"
                {...register('emailVerificationCode', {
                  required: 'Verification code is required.',
                  pattern: {
                    value: /^[0-9]{6}$/,
                    message: 'Enter the 6-digit code from your email.',
                  },
                })}
              />
              {errors.emailVerificationCode && (
                <small role="alert" className="mt-1 block text-[12px] text-[#ef4444]">
                  {errors.emailVerificationCode.message}
                </small>
              )}
            </div>

            <div className="flex items-center justify-between text-[12.5px] text-[#505575]">
              <button
                type="button"
                className="font-semibold text-[#7545ef] disabled:opacity-50"
                disabled={submitting || cooldown > 0 || attemptsLeft === 0}
                onClick={() => void sendCode()}
              >
                {cooldown > 0
                  ? `Resend code in ${cooldown}s`
                  : attemptsLeft === 0
                    ? 'Resend limit reached'
                    : 'Resend code'}
              </button>
              {attemptsLeft !== null && (
                <span>{attemptsLeft} attempts remaining</span>
              )}
            </div>

            <div className="flex gap-3 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setMessage(null);
                  setError(null);
                  setStep('send-code');
                }}
                className="h-[46px] w-1/3 rounded-xl border border-[#dce0f2] bg-[#f8f8fc] text-[14px] font-semibold text-[#11152c] transition hover:bg-white disabled:opacity-60"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="h-[46px] flex-1 rounded-xl bg-[linear-gradient(135deg,#8b5cf6_0%,#7545ef_50%,#5424ea_100%)] text-[14.5px] font-semibold text-white shadow-[0_10px_22px_rgba(117,69,239,0.3)] transition hover:brightness-105 disabled:opacity-60"
              >
                {submitting ? 'Creating account...' : 'Create account'}
              </button>
            </div>
          </>
        )}
      </form>

      <p className="mt-6 text-center text-[13.5px] text-[#505575]">
        Already have an account?{' '}
        <Link
          to={ROUTES.LOGIN}
          className="font-semibold text-[#7545ef] no-underline hover:no-underline"
        >
          Log in
        </Link>
      </p>
    </div>
  );
}
