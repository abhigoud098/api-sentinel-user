import { useEffect, useMemo, useRef, useState, type JSX } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  ArrowRight,
  Bell,
  Box,
  Check,
  ChevronDown,
  CircleCheck,
  Clock,
  Eye,
  Layers,
  Mail,
  PauseCircle,
  Pencil,
  Plus,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react';
import { api } from '@/api/sentinel';
import type { AlertSettings } from '@/api/contracts';
import { queryKeys } from '@/lib/queryKeys';
import ActionMenu from '@/components/Base/ActionMenu';
import ErrorState from '@/components/Base/ErrorState';
import RefreshIndicator from '@/components/Base/RefreshIndicator';
import { TableSkeleton } from '@/components/Base/Skeleton';
import { useAuth } from '@/hooks/useAuth';
import { updateMonitor, useMonitors } from '@/hooks/useMonitors';
import { useMonitorStore } from '@/stores/useMonitorStore';
import { ApiError } from '@/utils/api-error.utils';
import { endpoint } from '@/utils/incident.utils';
import { ROUTES } from '@/constants';
import type { Monitor } from '@/constants/monitors.constant';
import './alerts.css';

function ToggleSwitch({
  checked,
  label,
  disabled = false,
  onChange,
}: {
  checked: boolean;
  label: string;
  disabled?: boolean;
  onChange?: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => {
        if (!disabled && onChange) onChange(!checked);
      }}
      className={`relative inline-flex h-[26px] w-[48px] shrink-0 items-center rounded-full p-[3px] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7545ef] ${
        disabled ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'
      } ${
        checked
          ? 'bg-[linear-gradient(135deg,#8b5cf6_0%,#6b38f5_55%,#5424ea_100%)]'
          : 'bg-[#e2e5f3]'
      }`}
    >
      <span
        aria-hidden="true"
        className={`block h-[20px] w-[20px] rounded-full bg-white shadow-[0_1px_3px_rgba(17,21,44,0.2)] transition-transform ${
          checked ? 'translate-x-[22px]' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

function ComingSoonBadge() {
  return (
    <span className="inline-flex items-center rounded-full bg-[#eef0fa] px-2.5 py-0.5 text-[11px] font-semibold text-[#505575]">
      Coming soon
    </span>
  );
}

function MonitorStatusBadge({ status }: { status: Monitor['status'] }) {
  if (status === 'Up') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e6f9ed] px-2.5 py-1 text-[12px] font-semibold text-[#15803d]">
        <span
          className="h-1.5 w-1.5 rounded-full bg-[#16a34a]"
          aria-hidden="true"
        />
        Healthy
      </span>
    );
  }
  if (status === 'Down') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fee8e8] px-2.5 py-1 text-[12px] font-semibold text-[#dc2626]">
        <span
          className="h-1.5 w-1.5 rounded-full bg-[#ef4444]"
          aria-hidden="true"
        />
        Down
      </span>
    );
  }
  if (status === 'Paused') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fef3c7] px-2.5 py-1 text-[12px] font-semibold text-[#b45309]">
        <PauseCircle className="h-3.5 w-3.5" aria-hidden="true" />
        Paused
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef0fa] px-2.5 py-1 text-[12px] font-semibold text-[#505575]">
      <Activity className="h-3.5 w-3.5" aria-hidden="true" />
      Pending
    </span>
  );
}

function getAlertRule(
  monitor: Monitor,
  monitorAlertsOn: boolean,
  settings: AlertSettings
): { label: string; className: string } {
  if (monitor.status === 'Paused') {
    return {
      label: 'Paused, no alerts',
      className: 'border-[#fde68a] bg-[#fffbeb] text-[#b45309]',
    };
  }
  if (!monitorAlertsOn) {
    return {
      label: 'Alerts muted',
      className: 'border-[#e2e5f3] bg-[#f3f4fa] text-[#666c8e]',
    };
  }
  if (!settings.emailEnabled) {
    return {
      label: 'Email off',
      className: 'border-[#e2e5f3] bg-[#f3f4fa] text-[#666c8e]',
    };
  }
  if (settings.notifyOnDown && settings.notifyOnRecovery) {
    return {
      label: 'Down & Recovery',
      className: 'border-[#e4e7f4] bg-[#fafafe] text-[#3c4160]',
    };
  }
  if (settings.notifyOnDown) {
    return {
      label: 'Down only',
      className: 'border-[#fecaca] bg-[#fef2f2] text-[#dc2626]',
    };
  }
  if (settings.notifyOnRecovery) {
    return {
      label: 'Recovery only',
      className: 'border-[#bbf7d0] bg-[#f0fdf4] text-[#15803d]',
    };
  }
  return {
    label: 'No events',
    className: 'border-[#e2e5f3] bg-[#f3f4fa] text-[#666c8e]',
  };
}

export default function Notifications(): JSX.Element {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const monitorsQuery = useMonitors();
  const settingsQuery = useQuery({
    queryKey: queryKeys.alertSettings,
    queryFn: ({ signal }) => api.alertSettings(signal),
    staleTime: 60000,
  });

  const monitors = useMemo(
    () => monitorsQuery.data ?? [],
    [monitorsQuery.data]
  );

  const [draftSettings, setDraftSettings] = useState<AlertSettings | null>(
    null
  );
  const [monitorDraft, setMonitorDraft] = useState<Record<string, boolean>>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const headerCheckboxRef = useRef<HTMLInputElement>(null);

  const effectiveSettings: AlertSettings = useMemo(
    () =>
      draftSettings ??
      settingsQuery.data ?? {
        emailEnabled: true,
        notifyOnDown: true,
        notifyOnRecovery: true,
      },
    [draftSettings, settingsQuery.data]
  );

  const getMonitorAlertsEnabled = (m: Monitor) =>
    Object.prototype.hasOwnProperty.call(monitorDraft, m.id)
      ? monitorDraft[m.id]
      : (m.alertsEnabled ?? true);

  const changedSettings = useMemo<Partial<AlertSettings>>(() => {
    if (!settingsQuery.data || !draftSettings) return {};
    const patch: Partial<AlertSettings> = {};
    if (draftSettings.emailEnabled !== settingsQuery.data.emailEnabled) {
      patch.emailEnabled = draftSettings.emailEnabled;
    }
    if (draftSettings.notifyOnDown !== settingsQuery.data.notifyOnDown) {
      patch.notifyOnDown = draftSettings.notifyOnDown;
    }
    if (
      draftSettings.notifyOnRecovery !== settingsQuery.data.notifyOnRecovery
    ) {
      patch.notifyOnRecovery = draftSettings.notifyOnRecovery;
    }
    return patch;
  }, [draftSettings, settingsQuery.data]);

  const changedMonitors = useMemo(
    () =>
      monitors.filter((m) => {
        if (!Object.prototype.hasOwnProperty.call(monitorDraft, m.id)) {
          return false;
        }
        return monitorDraft[m.id] !== (m.alertsEnabled ?? true);
      }),
    [monitors, monitorDraft]
  );

  const hasSettingsChanges = Object.keys(changedSettings).length > 0;
  const isDirty = hasSettingsChanges || changedMonitors.length > 0;

  const allChecked =
    monitors.length > 0 && monitors.every((m) => getMonitorAlertsEnabled(m));
  const someChecked = monitors.some((m) => getMonitorAlertsEnabled(m));

  useEffect(() => {
    if (headerCheckboxRef.current) {
      headerCheckboxRef.current.indeterminate = !allChecked && someChecked;
    }
  }, [allChecked, someChecked]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const results = {
        settingsSaved: false,
        savedMonitorIds: [] as string[],
        errors: [] as string[],
      };

      if (hasSettingsChanges) {
        try {
          const updated = await api.editAlertSettings(changedSettings);
          queryClient.setQueryData(queryKeys.alertSettings, updated);
          results.settingsSaved = true;
        } catch (err) {
          if (!(err instanceof ApiError && err.type === 'cancelled')) {
            results.errors.push(
              err instanceof Error
                ? err.message
                : 'Could not save alert settings.'
            );
          }
        }
      }

      for (const monitor of changedMonitors) {
        try {
          const nextValue = Boolean(monitorDraft[monitor.id]);
          const updated = await api.editMonitor(Number(monitor.id), {
            alertsEnabled: nextValue,
          });
          updateMonitor(queryClient, monitor.id, updated);
          results.savedMonitorIds.push(monitor.id);
        } catch (err) {
          if (!(err instanceof ApiError && err.type === 'cancelled')) {
            results.errors.push(
              `${monitor.name}: ${err instanceof Error ? err.message : 'Update failed.'}`
            );
          }
        }
      }

      return results;
    },
    onSuccess: (results) => {
      if (results.settingsSaved) {
        setDraftSettings(null);
      }
      if (results.savedMonitorIds.length > 0) {
        setMonitorDraft((prev) => {
          const next = { ...prev };
          results.savedMonitorIds.forEach((id) => delete next[id]);
          return next;
        });
      }
      void queryClient.invalidateQueries({ queryKey: queryKeys.alertSettings });
      if (results.savedMonitorIds.length > 0) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.monitors });
      }

      if (results.errors.length > 0) {
        setSaveError(results.errors.join(' '));
      } else {
        setSaveError(null);
        useMonitorStore.setState({ notice: 'Alert settings saved.' });
      }
    },
    onError: (err) => {
      if (err instanceof ApiError && err.type === 'cancelled') return;
      setSaveError(
        err instanceof Error ? err.message : 'Could not save alert settings.'
      );
    },
  });

  const handleToggleSetting = (key: keyof AlertSettings, value: boolean) => {
    setSaveError(null);
    setDraftSettings((prev) => {
      const base = prev ??
        settingsQuery.data ?? {
          emailEnabled: true,
          notifyOnDown: true,
          notifyOnRecovery: true,
        };
      return { ...base, [key]: value };
    });
  };

  const handleToggleMonitor = (id: string, value: boolean) => {
    setSaveError(null);
    setMonitorDraft((prev) => ({ ...prev, [id]: value }));
  };

  const handleToggleAllMonitors = () => {
    if (!monitors.length) return;
    const nextValue = !allChecked;
    setSaveError(null);
    setMonitorDraft((prev) => {
      const next = { ...prev };
      monitors.forEach((m) => {
        next[m.id] = nextValue;
      });
      return next;
    });
  };

  const handleCancel = () => {
    setSaveError(null);
    setDraftSettings(null);
    setMonitorDraft({});
  };

  const visibleMonitorsError =
    monitorsQuery.error instanceof ApiError &&
    monitorsQuery.error.type === 'cancelled'
      ? null
      : monitorsQuery.error;

  const visibleSettingsError =
    settingsQuery.error instanceof ApiError &&
    settingsQuery.error.type === 'cancelled'
      ? null
      : settingsQuery.error;

  const isRefreshing =
    (monitorsQuery.isFetching && !monitorsQuery.isLoading) ||
    (settingsQuery.isFetching && !settingsQuery.isLoading);

  const settingsDisabled =
    settingsQuery.isLoading || !!visibleSettingsError || saveMutation.isPending;

  return (
    <div className="space-y-5 pb-4">
      {/* Page Header */}
      <header className="flex flex-wrap items-center gap-4">
        <span
          aria-hidden="true"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#e6e1ff] bg-[#f1eeff] text-[#7545ef] shadow-[0_4px_12px_rgba(117,69,239,0.08)]"
        >
          <Bell className="h-6 w-6" strokeWidth={1.9} />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-[24px] font-extrabold leading-tight tracking-[-0.03em] text-[#11152c] sm:text-[26px]">
              Monitor Agent Alerts
            </h1>
            <RefreshIndicator active={isRefreshing} />
          </div>
          <p className="mt-0.5 text-[13.5px] text-[#505575]">
            Configure alert rules for your monitored APIs and choose how and
            when to get notified.
          </p>
        </div>
      </header>

      {visibleSettingsError && (
        <ErrorState
          title="Couldn’t load alert settings"
          error={visibleSettingsError}
          retrying={settingsQuery.isFetching}
          onRetry={() => void settingsQuery.refetch()}
        />
      )}

      {saveError && (
        <div
          role="alert"
          className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[13px] font-medium text-[#dc2626]"
        >
          {saveError}
        </div>
      )}

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,0.44fr)_minmax(0,0.56fr)]">
        {/* Left Column: Alert Channels + Alert Events */}
        <div className="flex flex-col gap-5">
          {/* Alert Channels Card */}
          <section
            aria-labelledby="alert-channels-heading"
            className="rounded-2xl border border-[#eceff9] bg-white p-5 shadow-[0_6px_24px_-12px_rgba(17,21,44,0.08)] sm:p-6"
          >
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f1eeff] text-[#7545ef]"
              >
                <Bell className="h-5 w-5" strokeWidth={1.9} />
              </span>
              <div>
                <h2
                  id="alert-channels-heading"
                  className="text-[16px] font-bold leading-snug text-[#11152c]"
                >
                  Alert Channels
                </h2>
                <p className="text-[12.5px] text-[#505575]">
                  Where alerts are delivered for your monitored APIs.
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              {/* Email Row (Live toggle) */}
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[#eef0f8] bg-[#fafafe] p-3.5">
                <div className="flex min-w-0 items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#efeaff] text-[#7545ef]"
                  >
                    <Mail className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[14px] font-semibold text-[#11152c]">
                        Email
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                          effectiveSettings.emailEnabled
                            ? 'bg-[#e6f9ed] text-[#15803d]'
                            : 'bg-[#eef0fa] text-[#505575]'
                        }`}
                      >
                        {effectiveSettings.emailEnabled ? 'Enabled' : 'Off'}
                      </span>
                    </div>
                    <p className="text-[12px] text-[#505575]">
                      Get alerts in your inbox
                    </p>
                    <p
                      data-testid="alert-account-email"
                      className="mt-1 truncate text-[12px] font-medium text-[#3c4160]"
                    >
                      {user?.email ?? 'Account email unavailable'}
                    </p>
                  </div>
                </div>
                <ToggleSwitch
                  checked={effectiveSettings.emailEnabled}
                  disabled={settingsDisabled}
                  label="Email alerts"
                  onChange={(next) => handleToggleSetting('emailEnabled', next)}
                />
              </div>
            </div>
          </section>

          {/* Alert Events Card */}
          <section
            aria-labelledby="alert-events-heading"
            className="rounded-2xl border border-[#eceff9] bg-white p-5 shadow-[0_6px_24px_-12px_rgba(17,21,44,0.08)] sm:p-6"
          >
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f1eeff] text-[#7545ef]"
              >
                <ShieldCheck className="h-5 w-5" strokeWidth={1.9} />
              </span>
              <div>
                <h2
                  id="alert-events-heading"
                  className="text-[16px] font-bold leading-snug text-[#11152c]"
                >
                  Alert Events
                </h2>
                <p className="text-[12.5px] text-[#505575]">
                  Events that trigger email alerts for active monitors.
                </p>
              </div>
            </div>

            {!effectiveSettings.emailEnabled && (
              <p className="mt-3 rounded-lg bg-[#fffbeb] px-3 py-2 text-[12px] font-medium text-[#b45309]">
                Email alerts are currently off. No emails will be sent until you
                turn Email back on.
              </p>
            )}

            <div className="mt-4 space-y-3">
              {/* API Down */}
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[#eef0f8] bg-[#fafafe] p-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#fee8e8] text-[#ef4444]"
                  >
                    <TriangleAlert className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[14px] font-semibold text-[#11152c]">
                      API Down
                    </div>
                    <p className="text-[12px] text-[#505575]">
                      Sent when a monitor opens an incident.
                    </p>
                  </div>
                </div>
                <ToggleSwitch
                  checked={effectiveSettings.notifyOnDown}
                  disabled={settingsDisabled}
                  label="API Down alerts"
                  onChange={(next) => handleToggleSetting('notifyOnDown', next)}
                />
              </div>

              {/* API Recovered */}
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[#eef0f8] bg-[#fafafe] p-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e6f9ed] text-[#16a34a]"
                  >
                    <CircleCheck className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[14px] font-semibold text-[#11152c]">
                      API Recovered
                    </div>
                    <p className="text-[12px] text-[#505575]">
                      Sent when a failing monitor recovers.
                    </p>
                  </div>
                </div>
                <ToggleSwitch
                  checked={effectiveSettings.notifyOnRecovery}
                  disabled={settingsDisabled}
                  label="API Recovered alerts"
                  onChange={(next) =>
                    handleToggleSetting('notifyOnRecovery', next)
                  }
                />
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Monitored APIs Card */}
        <section
          aria-labelledby="monitored-apis-heading"
          className="alerts-menu flex flex-col rounded-2xl border border-[#eceff9] bg-white p-5 shadow-[0_6px_24px_-12px_rgba(17,21,44,0.08)] sm:p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f1eeff] text-[#7545ef]"
              >
                <Layers className="h-5 w-5" strokeWidth={1.9} />
              </span>
              <div>
                <h2
                  id="monitored-apis-heading"
                  className="text-[16px] font-bold leading-snug text-[#11152c]"
                >
                  Monitored APIs
                </h2>
                <p className="text-[12.5px] text-[#505575]">
                  Choose which monitors send email alerts.
                </p>
              </div>
            </div>

            <Link
              to={ROUTES.NEW_MONITOR}
              className="inline-flex h-[36px] shrink-0 items-center gap-1.5 rounded-xl border border-[#dcd7fe] bg-[#f5f3ff] px-3.5 text-[13px] font-semibold text-[#5424ea] no-underline transition hover:bg-[#ebe6ff] hover:no-underline"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Monitor
            </Link>
          </div>

          <div className="mt-5 flex-1">
            {monitorsQuery.isLoading ? (
              <TableSkeleton rows={5} />
            ) : visibleMonitorsError ? (
              <ErrorState
                title="Couldn’t load monitors"
                error={visibleMonitorsError}
                retrying={monitorsQuery.isFetching}
                onRetry={() => void monitorsQuery.refetch()}
              />
            ) : monitors.length === 0 ? (
              <div className="flex min-h-[240px] flex-col items-center justify-center rounded-xl border border-dashed border-[#dce0f2] bg-[#f8f8fd] px-6 py-12 text-center">
                <span
                  aria-hidden="true"
                  className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#efeaff] text-[#7545ef]"
                >
                  <Box className="h-5 w-5" />
                </span>
                <h3 className="mt-3 text-[15px] font-bold text-[#11152c]">
                  No monitors yet
                </h3>
                <p className="mt-1 max-w-sm text-[13px] text-[#505575]">
                  Add a monitor to start receiving Down and Recovery alerts on
                  your email.
                </p>
                <Link
                  to={ROUTES.NEW_MONITOR}
                  className="mt-4 inline-flex h-[38px] items-center gap-1.5 rounded-xl bg-[linear-gradient(135deg,#8b5cf6_0%,#7545ef_50%,#5424ea_100%)] px-4 text-[13px] font-semibold text-white no-underline shadow-[0_8px_18px_rgba(117,69,239,0.28)] hover:brightness-105 hover:no-underline"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add Monitor
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-[#edf0f8] text-[12px] font-semibold text-[#505575]">
                      <th className="w-10 py-3 pl-2 pr-2">
                        <input
                          ref={headerCheckboxRef}
                          type="checkbox"
                          checked={allChecked}
                          disabled={saveMutation.isPending}
                          onChange={handleToggleAllMonitors}
                          aria-label="Toggle alerts for all monitors"
                          className="h-4 w-4 cursor-pointer rounded accent-[#7545ef] disabled:cursor-not-allowed"
                        />
                      </th>
                      <th className="py-3 pr-3">API / Monitor</th>
                      <th className="py-3 pr-3">Status</th>
                      <th className="py-3 pr-3">Alert Rule</th>
                      <th className="w-10 py-3 pr-1 text-right">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f0f2fa]">
                    {monitors.map((m) => {
                      const monitorAlertsOn = getMonitorAlertsEnabled(m);
                      const rule = getAlertRule(
                        m,
                        monitorAlertsOn,
                        effectiveSettings
                      );
                      return (
                        <tr
                          key={m.id}
                          className="transition hover:bg-[#f9f9fe]"
                        >
                          <td className="py-3.5 pl-2 pr-2">
                            <input
                              type="checkbox"
                              checked={monitorAlertsOn}
                              disabled={saveMutation.isPending}
                              onChange={(e) =>
                                handleToggleMonitor(m.id, e.target.checked)
                              }
                              aria-label={`${m.name} alerts enabled`}
                              className="h-4 w-4 cursor-pointer rounded accent-[#7545ef] disabled:cursor-not-allowed"
                            />
                          </td>
                          <td className="py-3.5 pr-3">
                            <Link
                              to={`/monitors/${m.id}`}
                              className="flex items-center gap-3 no-underline hover:no-underline"
                            >
                              <span
                                aria-hidden="true"
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#efeaff] text-[#7545ef]"
                              >
                                <Box className="h-[18px] w-[18px]" />
                              </span>
                              <span className="min-w-0">
                                <span className="block truncate font-semibold text-[#11152c]">
                                  {m.name}
                                </span>
                                <span
                                  title={m.url}
                                  className="block max-w-[200px] truncate text-[12px] text-[#505575]"
                                >
                                  {endpoint(m.url) || m.url}
                                </span>
                              </span>
                            </Link>
                          </td>
                          <td className="py-3.5 pr-3">
                            <MonitorStatusBadge status={m.status} />
                          </td>
                          <td className="py-3.5 pr-3">
                            <span
                              className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-[12px] font-medium whitespace-nowrap ${rule.className}`}
                            >
                              {rule.label}
                            </span>
                          </td>
                          <td className="py-3.5 pr-1 text-right">
                            <ActionMenu label={`Actions for ${m.name}`}>
                              <div>
                                <Link to={`/monitors/${m.id}`}>
                                  <Eye
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                  View
                                </Link>
                                <Link to={`/monitors/${m.id}/edit`}>
                                  <Pencil
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                  Edit
                                </Link>
                              </div>
                            </ActionMenu>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Bottom Full-Width Card: Notification Timing (All Disabled, Coming Soon) */}
      <section
        aria-labelledby="notification-timing-heading"
        className="rounded-2xl border border-[#eceff9] bg-white p-5 shadow-[0_6px_24px_-12px_rgba(17,21,44,0.08)] sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f1eeff] text-[#7545ef]"
            >
              <Clock className="h-5 w-5" strokeWidth={1.9} />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="notification-timing-heading"
                  className="text-[16px] font-bold leading-snug text-[#11152c]"
                >
                  Notification Timing
                </h2>
                <ComingSoonBadge />
              </div>
              <p className="text-[12.5px] text-[#505575]">
                Control how frequently and when alerts are sent.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
          <div>
            <label
              htmlFor="alert-notify-on"
              className="mb-1.5 block text-[13px] font-semibold text-[#11152c]"
            >
              Notify on
            </label>
            <div className="relative">
              <select
                id="alert-notify-on"
                disabled
                defaultValue="coming-soon"
                className="h-[42px] w-full cursor-not-allowed appearance-none rounded-xl border border-[#e2e5f3] bg-[#f3f4fa] px-3.5 pr-9 text-[13px] font-medium text-[#666c8e]"
              >
                <option value="coming-soon">Coming soon</option>
              </select>
              <ChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8c92b8]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="alert-repeat"
              className="mb-1.5 block text-[13px] font-semibold text-[#11152c]"
            >
              Repeat alerts (if unresolved)
            </label>
            <div className="relative">
              <select
                id="alert-repeat"
                disabled
                defaultValue="coming-soon"
                className="h-[42px] w-full cursor-not-allowed appearance-none rounded-xl border border-[#e2e5f3] bg-[#f3f4fa] px-3.5 pr-9 text-[13px] font-medium text-[#666c8e]"
              >
                <option value="coming-soon">Coming soon</option>
              </select>
              <ChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8c92b8]"
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center gap-2.5">
              <ToggleSwitch
                checked={false}
                disabled
                label="Quiet hours (coming soon, disabled)"
              />
              <span className="text-[13px] font-semibold text-[#11152c]">
                Quiet hours (optional)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Clock
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8c92b8]"
                />
                <input
                  type="text"
                  disabled
                  aria-label="Quiet hours start"
                  placeholder="Coming soon"
                  value=""
                  readOnly
                  className="h-[42px] w-full cursor-not-allowed rounded-xl border border-[#e2e5f3] bg-[#f3f4fa] pl-8 pr-3 text-[13px] text-[#666c8e] placeholder:text-[#666c8e]"
                />
              </div>
              <ArrowRight
                aria-hidden="true"
                className="h-4 w-4 shrink-0 text-[#8c92b8]"
              />
              <div className="relative flex-1">
                <Clock
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8c92b8]"
                />
                <input
                  type="text"
                  disabled
                  aria-label="Quiet hours end"
                  placeholder="Coming soon"
                  value=""
                  readOnly
                  className="h-[42px] w-full cursor-not-allowed rounded-xl border border-[#e2e5f3] bg-[#f3f4fa] pl-8 pr-3 text-[13px] text-[#666c8e] placeholder:text-[#666c8e]"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer Actions */}
      <footer className="flex flex-wrap items-center justify-end gap-3 pt-1">
        {isDirty && (
          <p className="mr-auto text-[12.5px] font-medium text-[#5424ea]">
            You have unsaved alert changes
          </p>
        )}
        <button
          type="button"
          disabled={!isDirty || saveMutation.isPending}
          onClick={handleCancel}
          className="inline-flex h-[42px] items-center justify-center rounded-xl border border-[#dce0f2] bg-white px-6 text-[14px] font-semibold text-[#11152c] transition hover:bg-[#f8f8fd] disabled:cursor-not-allowed disabled:text-[#666c8e] disabled:opacity-60"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={!isDirty || saveMutation.isPending}
          onClick={() => saveMutation.mutate()}
          className="inline-flex h-[42px] items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,#8b5cf6_0%,#7545ef_50%,#5424ea_100%)] px-6 text-[14px] font-semibold text-white shadow-[0_8px_18px_rgba(117,69,239,0.28)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-55"
        >
          <Check className="h-4 w-4" aria-hidden="true" />
          {saveMutation.isPending ? 'Saving...' : 'Save changes'}
        </button>
      </footer>
    </div>
  );
}
