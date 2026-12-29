import { useState, type FormEvent, type JSX } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authSendCodeApi, authSignupApi } from '@/api/auth.api';
import { ROUTES } from '@/constants';
import { useAuth } from '@/hooks/useAuth';

export default function Signup(): JSX.Element {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [step, setStep] = useState<'send-code' | 'register'>('send-code');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [country, setCountry] = useState('IN');
  const [dialCode, setDialCode] = useState('+91');
  const [mobile, setMobile] = useState('');
  const [emailVerificationCode, setEmailVerificationCode] = useState('');
  const [mobileVerificationCode, setMobileVerificationCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSendCode = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setSubmitting(true);

    const res = await authSendCodeApi({
      email,
      mobile: mobile || undefined,
      country,
      type: 'register',
    });

    setSubmitting(false);
    if (res.success) {
      setMessage('Verification code sent. Please check your email.');
      setStep('register');
    } else {
      setError(res.error || 'Failed to send verification code.');
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const res = await authSignupApi({
      username,
      email,
      password,
      dialCode,
      mobile,
      country,
      emailVerificationCode,
      mobileVerificationCode,
    });

    setSubmitting(false);
    if (res.success && res.data) {
      login(res.data.accessToken, res.data.type);
      navigate(ROUTES.DASHBOARD, { replace: true });
    } else {
      setError(res.error || 'Registration failed.');
    }
  };

  return (
    <div className="mx-auto max-w-md py-10">
      <h1 className="mb-4 text-center text-2xl font-semibold">Create Account</h1>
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

      {step === 'send-code' ? (
        <form
          onSubmit={handleSendCode}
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
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Code</label>
              <input
                type="text"
                value={dialCode}
                onChange={(e) => setDialCode(e.target.value)}
                className="w-full rounded-md border px-3 py-2 text-sm"
              />
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-sm font-medium">Mobile</label>
              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="9876543210"
                className="w-full rounded-md border px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Country</label>
            <input
              type="text"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="w-full rounded-md border px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting ? 'Sending...' : 'Send Verification Code'}
          </button>
        </form>
      ) : (
        <form
          onSubmit={handleRegister}
          className="space-y-4 rounded-xl bg-white p-6 shadow-md"
        >
          <div>
            <label className="mb-1 block text-sm font-medium">Username</label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-md border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-md border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">
              Email Verification Code
            </label>
            <input
              type="text"
              required
              value={emailVerificationCode}
              onChange={(e) => setEmailVerificationCode(e.target.value)}
              className="w-full rounded-md border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">
              Mobile Verification Code
            </label>
            <input
              type="text"
              value={mobileVerificationCode}
              onChange={(e) => setMobileVerificationCode(e.target.value)}
              className="w-full rounded-md border px-3 py-2 text-sm"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setStep('send-code')}
              className="w-1/3 rounded-md border px-4 py-2 text-sm font-medium hover:bg-gray-50"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="w-2/3 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting ? 'Registering...' : 'Register'}
            </button>
          </div>
        </form>
      )}

      <p className="mt-4 text-center text-sm">
        Already have an account?{' '}
        <Link to={ROUTES.LOGIN} className="text-blue-600 hover:underline">
          Login
        </Link>
      </p>
    </div>
  );
}
