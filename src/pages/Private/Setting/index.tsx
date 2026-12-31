import { type JSX } from 'react';
import { useThemeStore } from '@/stores/useThemeStore';
import {
  usePreferencesStore,
  type DateFormatMode,
} from '@/stores/usePreferencesStore';
import { useMonitorStore } from '@/stores/useMonitorStore';

const INTERVAL_OPTIONS = [
  { label: '1 min', seconds: 60 },
  { label: '5 min', seconds: 300 },
  { label: '10 min', seconds: 600 },
  { label: '15 min', seconds: 900 },
  { label: '30 min', seconds: 1800 },
  { label: '1 hour', seconds: 3600 },
  { label: '6 hours', seconds: 21600 },
  { label: '24 hours', seconds: 86400 },
];

const COMMON_TIMEZONES = [
  'UTC',
  'Asia/Kolkata',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Tokyo',
  'Asia/Singapore',
  'Australia/Sydney',
];

export default function Setting(): JSX.Element {
  const { theme, setTheme } = useThemeStore();
  const {
    timezone,
    dateFormat,
    defaultIntervalSeconds,
    setTimezone,
    setDateFormat,
    setDefaultIntervalSeconds,
  } = usePreferencesStore();

  const browserTz =
    typeof Intl !== 'undefined'
      ? Intl.DateTimeFormat().resolvedOptions().timeZone
      : 'UTC';
  const timezones = Array.from(
    new Set([browserTz, timezone, ...COMMON_TIMEZONES].filter(Boolean))
  );

  const notify = (msg: string) => useMonitorStore.setState({ notice: msg });

  return (
    <div className="stack max-w-2xl">
      <header className="heading">
        <h1>Settings</h1>
        <p>
          Theme and display preferences are stored in this browser (no backend
          preferences endpoint exists yet).
        </p>
      </header>

      <section className="panel pad stack">
        <h2>Appearance</h2>
        <div className="flex flex-wrap gap-2">
          {(['light', 'dark'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              className={theme === mode ? 'btn primary' : 'btn'}
              aria-pressed={theme === mode}
              onClick={() => {
                setTheme(mode);
                notify(`Theme set to ${mode}.`);
              }}
            >
              {mode === 'light' ? 'Light' : 'Dark'}
            </button>
          ))}
        </div>
      </section>

      <section className="panel pad stack">
        <h2>Date &amp; time display</h2>
        <label htmlFor="pref-timezone">
          Time zone
          <select
            id="pref-timezone"
            value={timezone}
            onChange={(e) => {
              setTimezone(e.target.value);
              notify('Time zone updated.');
            }}
          >
            {timezones.map((tz) => (
              <option key={tz} value={tz}>
                {tz}
              </option>
            ))}
          </select>
        </label>

        <label htmlFor="pref-date-format">
          Date &amp; time format
          <select
            id="pref-date-format"
            value={dateFormat}
            onChange={(e) => {
              setDateFormat(e.target.value as DateFormatMode);
              notify('Date format updated.');
            }}
          >
            <option value="locale">Browser locale (default)</option>
            <option value="iso">ISO 8601 (YYYY-MM-DD HH:mm)</option>
            <option value="short">Short (MMM D, HH:mm)</option>
          </select>
        </label>
      </section>

      <section className="panel pad stack">
        <h2>Monitor defaults</h2>
        <label htmlFor="pref-default-interval">
          Default monitoring interval
          <select
            id="pref-default-interval"
            value={defaultIntervalSeconds}
            onChange={(e) => {
              setDefaultIntervalSeconds(Number(e.target.value));
              notify('Default monitoring interval updated.');
            }}
          >
            {INTERVAL_OPTIONS.map((opt) => (
              <option key={opt.seconds} value={opt.seconds}>
                {opt.label}
              </option>
            ))}
          </select>
          <small>Prefills the Create Monitor form.</small>
        </label>
      </section>
    </div>
  );
}
