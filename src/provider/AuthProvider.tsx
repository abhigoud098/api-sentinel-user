import React, { useEffect } from 'react';
import { useStore } from 'zustand';
import Cookies from 'js-cookie';
import { AuthContext } from '@/context/AuthContext';
import { authLogoutApi } from '@/api/auth.api';
import { api } from '@/api/sentinel';
import { session, clearSession } from '@/stores/session';
import client, { finishRefresh } from '@/lib/axios';
import type { Session } from '@/api/contracts';

async function profile(type: string, generation: number) {
  if (type !== 'user' && type !== 'admin') return false;
  try {
    const user = await (type === 'admin' ? api.admin() : api.me());
    if (!user?.id || generation !== session.getState().generation) return false;
    session.setState({ user, role: type, loading: false });
    return true;
  } catch {
    return false;
  }
}

async function login(type: string) {
  clearSession();
  return profile(type, session.getState().generation);
}
async function refreshUser() {
  const { role, generation } = session.getState();
  if (role) await profile(role, generation);
}
async function logout() {
  clearSession();
  await finishRefresh();
  try {
    await authLogoutApi();
  } catch {
    session.setState({
      notice:
        'Could not end the server session. Reconnect and sign out again before leaving this device.',
    });
  }
}
async function restore() {
  Cookies.remove('authToken');
  Cookies.remove('userType');
  const { generation } = session.getState();
  const google =
    !!sessionStorage.getItem('google-return') && location.pathname === '/';
  sessionStorage.removeItem('google-return');
  let ok = false;
  try {
    const { data } = await client.get<Pick<Session, 'type'>>('/auth/session');
    if (generation === session.getState().generation)
      ok = await profile(data.type, generation);
  } catch {
    // A signed-out browser has no session to restore.
  } finally {
    if (generation === session.getState().generation)
      session.setState({ loading: false });
    if (google) {
      history.replaceState(
        null,
        '',
        ok ? '/dashboard' : '/login?google=failed'
      );
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  }
}
let bootstrap: Promise<void> | undefined;
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { user, role, loading } = useStore(session);
  useEffect(() => {
    bootstrap ??= restore();
  }, []);
  return (
    <AuthContext.Provider
      value={{
        isAuthenticated: !!user,
        isLoading: loading,
        user,
        login,
        logout,
        refreshUser,
        userType: role,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
export default AuthProvider;
