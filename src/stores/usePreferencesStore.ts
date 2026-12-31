import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type DateFormatMode = 'locale' | 'iso' | 'short';

interface PreferencesState {
  timezone: string;
  dateFormat: DateFormatMode;
  defaultIntervalSeconds: number;
  setTimezone: (timezone: string) => void;
  setDateFormat: (dateFormat: DateFormatMode) => void;
  setDefaultIntervalSeconds: (seconds: number) => void;
}

const browserTimezone =
  typeof Intl !== 'undefined'
    ? Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
    : 'UTC';

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      timezone: browserTimezone,
      dateFormat: 'locale',
      defaultIntervalSeconds: 300,
      setTimezone: (timezone) => set({ timezone }),
      setDateFormat: (dateFormat) => set({ dateFormat }),
      setDefaultIntervalSeconds: (defaultIntervalSeconds) =>
        set({ defaultIntervalSeconds }),
    }),
    { name: 'sentinel-preferences' }
  )
);
