import { createContext } from 'react';
import type { IUser } from '@/interface';

interface AuthContextType {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: IUser | null;
  login: (token: string, userType: string) => void;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  userType: string | null;
}

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);
