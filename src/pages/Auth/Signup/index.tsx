import PasswordField from '@/components/Base/PasswordField';
import { useEffect, useState, type JSX } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { authSendCodeApi, authSignupApi } from '@/api/auth.api';
import { ApiError } from '@/utils/api-error.utils';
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

export default function Signup(): JSX.Element {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [step, setStep] = useState<'credentials' | 'send-code' | 'register'>(
    'credentials'
  );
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
    const email = getValues('email').trim();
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
          : 60;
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
        email: values.email.trim(),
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
      } else {
        setError(err instanceof Error ? err.message : 'Registration failed.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const passwordProps = register('password', {
    required: 'Password is required.',
    minLength: { value: 8, message: 'Use at least 8 characters.' },
    pattern: {
      value: /^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[^A-Za-z0-9\s]).{8,}$/,
      message: 'Include uppercase, lowercase, a number and a symbol.',
    },
  });

  const confirmProps = register('confirmPassword', {
    required: 'Please confirm your password.',
    validate: (val) => val === passwordValue || 'Passwords do not match.',
  });

  return (
    <>
      <h1>Create your account</h1>
      <p>Add your first monitor in a couple of minutes.</p>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        {message && (
          <p role="status" className="text-sm text-emerald-700 dark:text-emerald-300">
            {message}
          </p>
        )}
        {error && (
          <div className="alert" role="alert">
            {error}{' '}
            {duplicateEmail && <Link to={ROUTES.LOGIN}>Sign in instead</Link>}
          </div>
        )}

        {step === 'credentials' && (
          <>
            <label htmlFor="signup-email">
              Email
              <input
                id="signup-email"
                type="email"
                autoComplete="email"
                aria-invalid={!!errors.email || duplicateEmail}
                {...register('email', {
                  required: 'Email is required.',
                  pattern: {
                    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                    message: 'Enter a valid email address.',
                  },
                })}
              />
              {errors.email && (
                <small className="invalid" role="alert">
                  {errors.email.message}
                </small>
              )}
            </label>
            <PasswordField
              id="signup-password"
              label="Password"
              error={errors.password?.message}
              inputProps={passwordProps}
            />
            <PasswordField
              id="signup-confirm-password"
              label="Confirm password"
              hint=""
              error={errors.confirmPassword?.message}
              inputProps={confirmProps}
            />
            <button type="submit" className="btn primary" disabled={submitting}>
              Continue
            </button>
          </>
        )}

        {step === 'send-code' && (
          <>
            <div className="pair">
              <label htmlFor="signup-firstname">
                First name
                <input
                  id="signup-firstname"
                  autoComplete="given-name"
                  aria-invalid={!!errors.firstname}
                  {...register('firstname', {
                    required: 'First name is required.',
                    validate: (v) =>
                      v.trim().length > 0 || 'First name is required.',
                  })}
                />
                {errors.firstname && (
                  <small className="invalid" role="alert">
                    {errors.firstname.message}
                  </small>
                )}
              </label>
              <label htmlFor="signup-lastname">
                Last name
                <input
                  id="signup-lastname"
                  autoComplete="family-name"
                  aria-invalid={!!errors.lastname}
                  {...register('lastname', {
                    required: 'Last name is required.',
                    validate: (v) =>
                      v.trim().length > 0 || 'Last name is required.',
                  })}
                />
                {errors.lastname && (
                  <small className="invalid" role="alert">
                    {errors.lastname.message}
                  </small>
                )}
              </label>
            </div>
            <label htmlFor="signup-country">
              Country
              <input
                id="signup-country"
                maxLength={2}
                aria-invalid={!!errors.country}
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
                <small className="invalid" role="alert">
                  {errors.country.message}
                </small>
              )}
            </label>
            <div className="actions">
              <button
                className="btn"
                type="button"
                disabled={submitting}
                onClick={() => {
                  setError(null);
                  setStep('credentials');
                }}
              >
                Back
              </button>
              <button className="btn primary" type="submit" disabled={submitting}>
                {submitting ? 'Sending...' : 'Send verification code'}
              </button>
            </div>
          </>
        )}

        {step === 'register' && (
          <>
            <label htmlFor="signup-code">
              Email verification code
              <input
                id="signup-code"
                inputMode="numeric"
                maxLength={6}
                autoComplete="one-time-code"
                aria-invalid={!!errors.emailVerificationCode}
                {...register('emailVerificationCode', {
                  required: 'Verification code is required.',
                  pattern: {
                    value: /^[0-9]{6}$/,
                    message: 'Enter the 6-digit code from your email.',
                  },
                })}
              />
              {errors.emailVerificationCode && (
                <small className="invalid" role="alert">
                  {errors.emailVerificationCode.message}
                </small>
              )}
            </label>
            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                className="underline disabled:opacity-50"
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
            <div className="actions">
              <button
                className="btn"
                type="button"
                disabled={submitting}
                onClick={() => {
                  setMessage(null);
                  setError(null);
                  setStep('send-code');
                }}
              >
                Back
              </button>
              <button className="btn primary" type="submit" disabled={submitting}>
                {submitting ? 'Creating account...' : 'Create account'}
              </button>
            </div>
          </>
        )}
      </form>

      <footer>
        Already have an account? <Link to={ROUTES.LOGIN}>Sign in</Link>
      </footer>
    </>
  );
}
