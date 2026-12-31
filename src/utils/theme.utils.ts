import { themeConfig, type ThemeMode } from '@/config';

// helper to apply theme to <html> as CSS vars + dark class
export function applyTheme(theme: ThemeMode) {
  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'dark');
  const themeVars = themeConfig.colors[theme];
  Object.entries(themeVars).forEach(([key, value]) => {
    root.style.setProperty(`--color-${key}`, value);
  });
}
