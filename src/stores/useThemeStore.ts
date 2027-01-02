import { create } from 'zustand';
import { type ThemeMode } from '../config';
import { applyTheme } from '../utils/theme.utils';

interface ThemeState {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
}

export const useThemeStore = create<ThemeState>()(() => ({
  theme: 'light',
  setTheme: () => {
    applyTheme('light');
  },
  toggleTheme: () => {
    applyTheme('light');
  },
}));
