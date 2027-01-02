export type ThemeMode = 'light' | 'dark';

export interface ThemeConfig {
  colors: {
    light: {
      background: string;
      card: string;
      text: string;
      'text-secondary': string;
      primary: string;
      'primary-dark': string;
      secondary: string;
      success: string;
      error: string;
      warning: string;
    };
    dark: {
      background: string;
      card: string;
      text: string;
      'text-secondary': string;
      primary: string;
      'primary-dark': string;
      secondary: string;
      success: string;
      error: string;
      warning: string;
    };
  };
}

export const themeConfig: ThemeConfig = {
  colors: {
    light: {
      background: '#EEF0FA',
      card: '#F8F8FC',
      text: '#11152C',
      'text-secondary': '#505575',
      primary: '#7545EF',
      'primary-dark': '#5424EA',
      secondary: '#9865FF',
      success: '#16A34A',
      error: '#EF4444',
      warning: '#F59E0B',
    },
    dark: {
      background: '#0D0E1B',
      card: '#15172B',
      text: '#F8F8FC',
      'text-secondary': '#9EA4C4',
      primary: '#8B62F7',
      'primary-dark': '#7545EF',
      secondary: '#9865FF',
      success: '#22C55E',
      error: '#F87171',
      warning: '#FBBF24',
    },
  },
};
