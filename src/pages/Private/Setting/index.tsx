import { useState, type FormEvent, type JSX } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff } from 'lucide-react';
import { api } from '@/api/sentinel';
import type { User, UserEdit } from '@/api/contracts';
import ErrorState from '@/components/Base/ErrorState';
import RefreshIndicator from '@/components/Base/RefreshIndicator';
import { queryKeys } from '@/lib/queryKeys';
import { useAuth } from '@/hooks/useAuth';
import {
  usePreferencesStore,
  type DateFormatMode,
} from '@/stores/usePreferencesStore';
import { ApiError } from '@/utils/api-error.utils';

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

const CARD_CLASS =
  'rounded-2xl border border-[#eceff9] bg-white p-5 shadow-[0_6px_24px_-12px_rgba(17,21,44,0.08)] sm:p-6';

const LABEL_CLASS = 'mb-1.5 block text-[13px] font-semibold text-[#232744]';

const INPUT_CLASS =
  'h-[44px] w-full rounded-xl border border-[#dfe3f2] bg-[#f7f8fc] px-3.5 text-[14px] text-[#11152c] transition placeholder:text-[#868ca8] focus:border-[#7545ef] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#7545ef]/20 disabled:cursor-not-allowed disabled:bg-[#f0f2f8] disabled:text-[#666c8e]';

const PRIMARY_BTN_CLASS =
  'inline-flex h-[42px] items-center justify-center rounded-xl bg-[linear-gradient(135deg,#8b5cf6_0%,#7545ef_50%,#5424ea_100%)] px-6 text-[13.5px] font-semibold text-white shadow-[0_8px_18px_rgba(117,69,239,0.28)] transition hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7545ef] disabled:cursor-not-allowed disabled:opacity-55';

interface ProfileDraft {
  firstname?: string;
  lastname?: string;
  country?: string;
}

interface PreferencesDraft {
  timezone?: string;
  dateFormat?: DateFormatMode;
  defaultIntervalSeconds?: number;
}

function ProfileSkeleton() {
  return (
    <div
      aria-label="Loading profile"
      aria-busy="true"
      className="animate-pulse space-y-4 pt-2"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <div className="h-3.5 w-20 rounded bg-[#eef0fa]" />
          <div className="h-[44px] rounded-xl bg-[#f1f3fb]" />
        </div>
        <div className="space-y-2">
          <div className="h-3.5 w-20 rounded bg-[#eef0fa]" />
          <div className="h-[44px] rounded-xl bg-[#f1f3fb]" />
        </div>
      </div>
      <div className="space-y-2">
        <div className="h-3.5 w-44 rounded bg-[#eef0fa]" />
        <div className="h-[44px] rounded-xl bg-[#f1f3fb]" />
      </div>
      <div className="space-y-2">
        <div className="h-3.5 w-16 rounded bg-[#eef0fa]" />
        <div className="h-[44px] rounded-xl bg-[#f1f3fb]" />
      </div>
      <div className="flex justify-end pt-1">
        <div className="h-[42px] w-32 rounded-xl bg-[#ebe6ff]" />
      </div>
    </div>
  );
}

function formatPasswordError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.statusCode === 429) {
      return `Too many attempts. Try again in ${error.retryAfter ?? 60}s.`;
    }
    if (error.statusCode === 500) {
      return 'Could not update password. Your current password may be incorrect, or if you signed in with Google your account may not have a password set yet.';
    }
    return error.message;
  }
  return error instanceof Error
    ? error.message
    : 'Could not update password. Please try again.';
}

function splitValidationMessages(message: string): string[] {
  return message
    .split('; ')
    .map((part) => part.trim())
    .filter(Boolean);
}

function ProfileCard({ userType }: { userType: string | null }) {
  const { refreshUser } = useAuth();
  const queryClient = useQueryClient();

  const profileQuery = useQuery<User>({
    queryKey: queryKeys.profile(userType),
    queryFn: ({ signal }) => api.me(signal),
  });

  const [draft, setDraft] = useState<ProfileDraft>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const serverFirstname = profileQuery.data?.firstname ?? '';
  const serverLastname = profileQuery.data?.lastname ?? '';
  const serverCountry = profileQuery.data?.country ?? '';
  const serverEmail = profileQuery.data?.email ?? '';

  const firstname = draft.firstname ?? serverFirstname;
  const lastname = draft.lastname ?? serverLastname;
  const country = draft.country ?? serverCountry;

  const trimmedFirstname = firstname.trim();
  const trimmedLastname = lastname.trim();
  const trimmedCountry = country.trim();

  const changes: UserEdit = {};
  if (profileQuery.data) {
    if (trimmedFirstname !== serverFirstname.trim()) {
      changes.firstname = trimmedFirstname;
    }
    if (trimmedLastname !== serverLastname.trim()) {
      changes.lastname = trimmedLastname;
    }
    if (trimmedCountry !== serverCountry.trim()) {
      changes.country = trimmedCountry;
    }
  }
  const isDirty = Object.keys(changes).length > 0;

  const saveMutation = useMutation({
    mutationFn: (payload: UserEdit) => api.editMe(payload),
    onSuccess: (_res, payload) => {
      queryClient.setQueryData<User | undefined>(
        queryKeys.profile(userType),
        (prev) =>
          prev
            ? {
                ...prev,
                ...(payload.firstname !== undefined
                  ? { firstname: payload.firstname }
                  : {}),
                ...(payload.lastname !== undefined
                  ? { lastname: payload.lastname }
                  : {}),
                ...(payload.country !== undefined
                  ? { country: payload.country }
                  : {}),
              }
            : prev
      );
      setDraft({});
      setFormError(null);
      setSuccessMsg('Profile updated.');
      void queryClient.invalidateQueries({
        queryKey: queryKeys.profile(userType),
      });
      void refreshUser();
    },
    onError: (err) => {
      if (err instanceof ApiError && err.type === 'cancelled') return;
      setSuccessMsg(null);
      setFormError(
        err instanceof Error
          ? err.message
          : 'Could not save profile changes. Please try again.'
      );
    },
  });

  const visibleProfileError =
    profileQuery.error instanceof ApiError &&
    profileQuery.error.type === 'cancelled'
      ? null
      : profileQuery.error;

  const updateField = (field: keyof ProfileDraft, value: string) => {
    setFormError(null);
    setSuccessMsg(null);
    setDraft((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSuccessMsg(null);

    if (!profileQuery.data || saveMutation.isPending) return;

    if (!trimmedFirstname) {
      setFormError('First name is required.');
      return;
    }
    if (!trimmedLastname) {
      setFormError('Last name is required.');
      return;
    }
    if ('country' in changes && !trimmedCountry) {
      setFormError('Country cannot be empty.');
      return;
    }
    if (!isDirty) return;

    saveMutation.mutate(changes);
  };

  return (
    <section aria-labelledby="settings-profile-heading" className={CARD_CLASS}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id="settings-profile-heading"
            className="text-[18px] font-bold leading-snug tracking-[-0.02em] text-[#11152c]"
          >
            Profile
          </h2>
          <p className="mt-0.5 text-[13px] text-[#505575]">
            Your account details.
          </p>
        </div>
        <RefreshIndicator
          active={profileQuery.isFetching && !profileQuery.isLoading}
        />
      </div>

      <div className="mt-5">
        {profileQuery.isLoading ? (
          <ProfileSkeleton />
        ) : visibleProfileError ? (
          <ErrorState
            title="Couldn’t load profile"
            error={visibleProfileError}
            retrying={profileQuery.isFetching}
            onRetry={() => void profileQuery.refetch()}
          />
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="profile-firstname" className={LABEL_CLASS}>
                  First name
                </label>
                <input
                  id="profile-firstname"
                  type="text"
                  autoComplete="given-name"
                  value={firstname}
                  disabled={saveMutation.isPending}
                  onChange={(e) => updateField('firstname', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor="profile-lastname" className={LABEL_CLASS}>
                  Last name
                </label>
                <input
                  id="profile-lastname"
                  type="text"
                  autoComplete="family-name"
                  value={lastname}
                  disabled={saveMutation.isPending}
                  onChange={(e) => updateField('lastname', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div>
              <label htmlFor="profile-email" className={LABEL_CLASS}>
                Email (cannot be changed here)
              </label>
              <input
                id="profile-email"
                type="email"
                value={serverEmail}
                readOnly
                disabled
                autoComplete="email"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="profile-country" className={LABEL_CLASS}>
                Country
              </label>
              <input
                id="profile-country"
                type="text"
                autoComplete="country-name"
                placeholder="e.g. IN, US"
                value={country}
                disabled={saveMutation.isPending}
                onChange={(e) => updateField('country', e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            {formError && (
              <div
                role="alert"
                className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[13px] font-medium text-[#dc2626]"
              >
                {formError}
              </div>
            )}

            {successMsg && (
              <div
                role="status"
                className="rounded-xl border border-[#bbf7d0] bg-[#f0fdf4] px-3.5 py-2.5 text-[13px] font-medium text-[#15803d]"
              >
                {successMsg}
              </div>
            )}

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={!isDirty || saveMutation.isPending}
                className={PRIMARY_BTN_CLASS}
              >
                {saveMutation.isPending ? 'Saving...' : 'Save profile'}
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}

function ChangePasswordCard() {
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () => api.changePassword({ oldPassword, newPassword }),
    onSuccess: () => {
      setOldPassword('');
      setNewPassword('');
      setShowOld(false);
      setShowNew(false);
      setFormError(null);
      setSuccessMsg('Password updated.');
    },
    onError: (err) => {
      if (err instanceof ApiError && err.type === 'cancelled') return;
      setSuccessMsg(null);
      setFormError(formatPasswordError(err));
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSuccessMsg(null);

    if (mutation.isPending) return;
    if (!oldPassword) {
      setFormError('Enter your current password.');
      return;
    }
    if (!newPassword) {
      setFormError('Enter a new password.');
      return;
    }

    mutation.mutate();
  };

  const errorItems = formError ? splitValidationMessages(formError) : [];

  return (
    <section aria-labelledby="settings-password-heading" className={CARD_CLASS}>
      <h2
        id="settings-password-heading"
        className="text-[18px] font-bold leading-snug tracking-[-0.02em] text-[#11152c]"
      >
        Change password
      </h2>
      <p className="mt-0.5 text-[13px] text-[#505575]">
        Use a strong password you do not use elsewhere.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        <div>
          <label htmlFor="current-password" className={LABEL_CLASS}>
            Current password
          </label>
          <div className="relative">
            <input
              id="current-password"
              type={showOld ? 'text' : 'password'}
              autoComplete="current-password"
              value={oldPassword}
              disabled={mutation.isPending}
              onChange={(e) => {
                setFormError(null);
                setSuccessMsg(null);
                setOldPassword(e.target.value);
              }}
              className={`${INPUT_CLASS} pr-11`}
            />
            <button
              type="button"
              onClick={() => setShowOld((v) => !v)}
              aria-label={
                showOld ? 'Hide current password' : 'Show current password'
              }
              className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-xl text-[#666c8e] transition hover:text-[#11152c] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#7545ef]"
            >
              {showOld ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="new-password" className={LABEL_CLASS}>
            New password
          </label>
          <div className="relative">
            <input
              id="new-password"
              type={showNew ? 'text' : 'password'}
              autoComplete="new-password"
              value={newPassword}
              disabled={mutation.isPending}
              onChange={(e) => {
                setFormError(null);
                setSuccessMsg(null);
                setNewPassword(e.target.value);
              }}
              className={`${INPUT_CLASS} pr-11`}
            />
            <button
              type="button"
              onClick={() => setShowNew((v) => !v)}
              aria-label={showNew ? 'Hide new password' : 'Show new password'}
              className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-xl text-[#666c8e] transition hover:text-[#11152c] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#7545ef]"
            >
              {showNew ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          <p className="mt-1.5 text-[12px] text-[#666c8e]">
            Min 8 characters with uppercase, lowercase, a number and a symbol.
          </p>
        </div>

        {errorItems.length > 0 && (
          <div
            role="alert"
            className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[13px] font-medium text-[#dc2626]"
          >
            {errorItems.length === 1 ? (
              errorItems[0]
            ) : (
              <ul className="list-disc space-y-1 pl-4">
                {errorItems.map((msg) => (
                  <li key={msg}>{msg}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            className="rounded-xl border border-[#bbf7d0] bg-[#f0fdf4] px-3.5 py-2.5 text-[13px] font-medium text-[#15803d]"
          >
            {successMsg}
          </div>
        )}

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={!oldPassword || !newPassword || mutation.isPending}
            className={PRIMARY_BTN_CLASS}
          >
            {mutation.isPending ? 'Updating...' : 'Update password'}
          </button>
        </div>
      </form>
    </section>
  );
}

function PreferencesCard() {
  const {
    timezone: savedTimezone,
    dateFormat: savedDateFormat,
    defaultIntervalSeconds: savedDefaultInterval,
    setTimezone,
    setDateFormat,
    setDefaultIntervalSeconds,
  } = usePreferencesStore();

  const [draft, setDraft] = useState<PreferencesDraft>({});
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const timezone = draft.timezone ?? savedTimezone;
  const dateFormat = draft.dateFormat ?? savedDateFormat;
  const defaultIntervalSeconds =
    draft.defaultIntervalSeconds ?? savedDefaultInterval;

  const isDirty =
    timezone !== savedTimezone ||
    dateFormat !== savedDateFormat ||
    defaultIntervalSeconds !== savedDefaultInterval;

  const browserTz =
    typeof Intl !== 'undefined'
      ? Intl.DateTimeFormat().resolvedOptions().timeZone
      : 'UTC';
  const timezones = Array.from(
    new Set([browserTz, savedTimezone, timezone, ...COMMON_TIMEZONES].filter(Boolean))
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!isDirty) return;

    setTimezone(timezone);
    setDateFormat(dateFormat);
    setDefaultIntervalSeconds(defaultIntervalSeconds);
    setDraft({});
    setSuccessMsg('Preferences saved.');
  };

  return (
    <section
      aria-labelledby="settings-preferences-heading"
      className={CARD_CLASS}
    >
      <h2
        id="settings-preferences-heading"
        className="text-[18px] font-bold leading-snug tracking-[-0.02em] text-[#11152c]"
      >
        Preferences
      </h2>
      <p className="mt-0.5 text-[13px] text-[#505575]">
        Saved in this browser.
      </p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label htmlFor="pref-timezone" className={LABEL_CLASS}>
            Time zone
          </label>
          <select
            id="pref-timezone"
            value={timezone}
            onChange={(e) => {
              setSuccessMsg(null);
              setDraft((prev) => ({ ...prev, timezone: e.target.value }));
            }}
            className={INPUT_CLASS}
          >
            {timezones.map((tz) => (
              <option key={tz} value={tz}>
                {tz}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pref-date-format" className={LABEL_CLASS}>
              Date format
            </label>
            <select
              id="pref-date-format"
              value={dateFormat}
              onChange={(e) => {
                setSuccessMsg(null);
                setDraft((prev) => ({
                  ...prev,
                  dateFormat: e.target.value as DateFormatMode,
                }));
              }}
              className={INPUT_CLASS}
            >
              <option value="locale">Browser locale</option>
              <option value="iso">ISO 8601 (YYYY-MM-DD HH:mm)</option>
              <option value="short">Short (MMM D, HH:mm)</option>
            </select>
          </div>

          <div>
            <label htmlFor="pref-default-interval" className={LABEL_CLASS}>
              Default interval
            </label>
            <select
              id="pref-default-interval"
              value={defaultIntervalSeconds}
              onChange={(e) => {
                setSuccessMsg(null);
                setDraft((prev) => ({
                  ...prev,
                  defaultIntervalSeconds: Number(e.target.value),
                }));
              }}
              className={INPUT_CLASS}
            >
              {INTERVAL_OPTIONS.map((opt) => (
                <option key={opt.seconds} value={opt.seconds}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {successMsg && (
          <div
            role="status"
            className="rounded-xl border border-[#bbf7d0] bg-[#f0fdf4] px-3.5 py-2.5 text-[13px] font-medium text-[#15803d]"
          >
            {successMsg}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="text-[12px] text-[#666c8e]">
            Saved in this browser
          </span>
          <button
            type="submit"
            disabled={!isDirty}
            className={PRIMARY_BTN_CLASS}
          >
            Save preferences
          </button>
        </div>
      </form>
    </section>
  );
}

export default function Setting(): JSX.Element {
  const { userType } = useAuth();

  return (
    <div className="space-y-5 pb-4">
      <header>
        <h1 className="text-[26px] font-extrabold leading-tight tracking-[-0.03em] text-[#11152c] sm:text-[28px]">
          Settings
        </h1>
        <p className="mt-1 text-[13.5px] text-[#505575]">
          Manage your profile, password and display preferences.
        </p>
      </header>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <ProfileCard userType={userType} />
        <div className="flex flex-col gap-5">
          <ChangePasswordCard />
          <PreferencesCard />
        </div>
      </div>
    </div>
  );
}
