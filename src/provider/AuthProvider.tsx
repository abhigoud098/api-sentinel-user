import React, { useCallback, useEffect, useState } from 'react';
import Cookies from 'js-cookie';
import { AuthContext } from '@/context/AuthContext';
import { authLogoutApi } from '@/api/auth.api';
import { fetchMeApi } from '@/api/users.api';
import type { IUser } from '@/interface';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<IUser | null>(null);
  const [userType, setUserType] = useState<string | null>(null);

  const refreshUser = useCallback(async () => {
    const res = await fetchMeApi();
    if (res.success && res.data) {
      setUser(res.data);
      setIsAuthenticated(true);
      setUserType(Cookies.get('userType') || null);
    } else {
      setUser(null);
      setIsAuthenticated(false);
      setUserType(null);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const initAuth = async () => {
      try {
        const res = await fetchMeApi();
        if (!active) return;
        if (res.success && res.data) {
          setUser(res.data);
          setIsAuthenticated(true);
          setUserType(Cookies.get('userType') || null);
        } else {
          setUser(null);
          setIsAuthenticated(false);
          setUserType(null);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };
    initAuth();
    return () => {
      active = false;
    };
  }, []);

  const login = (token: string, type: string) => {
    Cookies.set('authToken', token, {
      expires: 7,
      sameSite: 'lax',
    });
    Cookies.set('userType', type, {
      expires: 7,
      sameSite: 'lax',
    });
    setIsAuthenticated(true);
    setUserType(type);
    void refreshUser();
  };

  const logout = async () => {
    try {
      await authLogoutApi();
    } finally {
      Cookies.remove('authToken');
      Cookies.remove('userType');
      setUser(null);
      setIsAuthenticated(false);
      setUserType(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        isLoading,
        user,
        login,
        logout,
        refreshUser,
        userType,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;
