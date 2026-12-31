import { useState, type FormEvent, type JSX } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authForgotPasswordApi, authResetPasswordApi } from '@/api/auth.api';
import { ApiError } from '@/utils/api-error.utils';
import PasswordField from '@/components/Base/PasswordField';
import { ROUTES } from '@/constants';

export default function ForgotPassword(): JSX.Element {
  const navigate = useNavigate();
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleRequestCode = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setSubmitting(true);

    try {
      await authForgotPasswordApi({ email });
      setMessage('Reset code sent to your email.');
      setStep('reset');
    } catch (err) {
      if (err instanceof ApiError && err.type === 'cancelled') return;
      if (err instanceof ApiError && err.statusCode === 429) {
        setError('Too many requests. Please wait a moment and try again.');
      } else {
        setError(
          err instanceof Error ? err.message : 'Failed to send reset code.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setSubmitting(true);

    try {
      await authResetPasswordApi({
        email,
        code,
        newPassword,
      });
      navigate(ROUTES.LOGIN, { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.type === 'cancelled') return;
      if (err instanceof ApiError && err.statusCode === 429) {
        setError('Too many attempts. Please wait a moment and try again.');
      } else {
        setError(
          err instanceof Error ? err.message : 'Failed to reset password.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-10">
      <h1 className="mb-4 text-center text-2xl font-semibold">
        {step === 'request' ? 'Forgot Password' : 'Reset Password'}
      </h1>
      {error && (
        <div role="alert" className="alert mb-4">
          {error}
        </div>
      )}
      {message && (
        <div role="status" className="mb-4 rounded-md border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
          {message}
        </div>
      )}

      {step === 'request' ? (
        <form onSubmit={handleRequestCode} className="space-y-4">
          <div>
            <label htmlFor="forgot-email" className="mb-1 block text-sm font-medium">
              Email
            </label>
            <input
              id="forgot-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-md border px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="btn primary w-full"
          >
            {submitting ? 'Sending...' : 'Send Reset Code'}
          </button>
        </form>
      ) : (
        <form onSubmit={handleResetPassword} className="space-y-4">
          <div>
            <label htmlFor="reset-code" className="mb-1 block text-sm font-medium">
              Reset Code
            </label>
            <input
              id="reset-code"
              type="text"
              required
              pattern="[0-9]{6}"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full rounded-md border px-3 py-2 text-sm"
            />
          </div>
          <PasswordField
            id="reset-new-password"
            label="New Password"
            value={newPassword}
            change={setNewPassword}
          />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setStep('request')}
              className="btn w-1/3"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn primary w-2/3"
            >
              {submitting ? 'Resetting...' : 'Reset Password'}
            </button>
          </div>
        </form>
      )}

      <p className="mt-4 text-center text-sm">
        <Link to={ROUTES.LOGIN} className="underline">
          Back to Login
        </Link>
      </p>
    </div>
  );
}
