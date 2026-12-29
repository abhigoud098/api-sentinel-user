import { useState, type FormEvent, type JSX } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authForgotPasswordApi, authResetPasswordApi } from '@/api/auth.api';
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

    const res = await authForgotPasswordApi({ email });
    setSubmitting(false);

    if (res.success) {
      setMessage('Reset code sent to your email.');
      setStep('reset');
    } else {
      setError(res.error || 'Failed to send reset code.');
    }
  };

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setSubmitting(true);

    const res = await authResetPasswordApi({
      email,
      code,
      newPassword,
    });
    setSubmitting(false);

    if (res.success) {
      navigate(ROUTES.LOGIN, { replace: true });
    } else {
      setError(res.error || 'Failed to reset password.');
    }
  };

  return (
    <div className="mx-auto max-w-md py-10">
      <h1 className="mb-4 text-center text-2xl font-semibold">
        {step === 'request' ? 'Forgot Password' : 'Reset Password'}
      </h1>
      {error && (
        <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {message && (
        <div className="mb-4 rounded-md bg-green-50 p-3 text-sm text-green-700">
          {message}
        </div>
      )}

      {step === 'request' ? (
        <form
          onSubmit={handleRequestCode}
          className="space-y-4 rounded-xl bg-white p-6 shadow-md"
        >
          <div>
            <label className="mb-1 block text-sm font-medium">Email</label>
            <input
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
            className="w-full rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting ? 'Sending...' : 'Send Reset Code'}
          </button>
        </form>
      ) : (
        <form
          onSubmit={handleResetPassword}
          className="space-y-4 rounded-xl bg-white p-6 shadow-md"
        >
          <div>
            <label className="mb-1 block text-sm font-medium">Reset Code</label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full rounded-md border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">
              New Password
            </label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-md border px-3 py-2 text-sm"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setStep('request')}
              className="w-1/3 rounded-md border px-4 py-2 text-sm font-medium hover:bg-gray-50"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="w-2/3 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting ? 'Resetting...' : 'Reset Password'}
            </button>
          </div>
        </form>
      )}

      <p className="mt-4 text-center text-sm">
        <Link to={ROUTES.LOGIN} className="text-blue-600 hover:underline">
          Back to Login
        </Link>
      </p>
    </div>
  );
}
