import { themeConfig, type ThemeMode } from '@/config';

// Light mode only for now: always ensure `dark` class is removed and light vars are applied.
export function applyTheme(_theme?: ThemeMode) {
  void _theme;
  const root = document.documentElement;
  root.classList.remove('dark');
  const themeVars = themeConfig.colors.light;
  Object.entries(themeVars).forEach(([key, value]) => {
    root.style.setProperty(`--color-${key}`, value);
  });
}
