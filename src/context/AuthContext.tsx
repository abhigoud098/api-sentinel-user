import { createContext } from 'react';
import type { IUser } from '@/interface';

interface AuthContextType {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: IUser | null;
  login: (type: string) => Promise<boolean>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  userType: string | null;
}

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);
