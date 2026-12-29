import { useState, type JSX } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import DynamicForm from '@/components/Form';
import { loginFormConfig } from '@/config';
import { ROUTES } from '@/constants';
import { authLoginApi } from '@/api/auth.api';
import { useAuth } from '@/hooks/useAuth';
import type { ILoginFormSubmitData } from '@/interface';

export default function Login(): JSX.Element {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (data: ILoginFormSubmitData) => {
    setError(null);
    const res = await authLoginApi({
      email: data.email,
      password: data.password,
    });

    if (res.success && res.data) {
      login(res.data.accessToken, res.data.type);
      navigate(ROUTES.DASHBOARD, { replace: true });
    } else {
      setError(res.error || 'Login failed. Please check your credentials.');
    }
  };

  return (
    <div className="mx-auto max-w-md py-10">
      <h1 className="mb-4 text-center text-2xl font-semibold">Login</h1>
      {error && (
        <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}
      <DynamicForm
        fields={loginFormConfig}
        onSubmit={handleSubmit}
        button={{ variant: 'primary', label: 'Sign In' }}
      />
      <div className="mt-4 flex justify-between text-sm">
        <Link to={ROUTES.FORGOT_PASSWORD} className="text-blue-600 hover:underline">
          Forgot password?
        </Link>
        <Link to={ROUTES.SIGNUP} className="text-blue-600 hover:underline">
          Create an account
        </Link>
      </div>
    </div>
  );
}
