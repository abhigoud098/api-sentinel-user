import {
  type QueryClient,
  useQuery,
  queryOptions,
} from '@tanstack/react-query';
import { api } from '@/api/sentinel';
import { queryKeys } from '@/lib/queryKeys';
import type {
  Monitor as RecordData,
  Check,
  AnalyticsRange,
} from '@/api/contracts';
import type { Monitor } from '@/constants/monitors.constant';
export function timestamp(value: string | null) {
  return value
    ? new Date(value).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '–';
}
export function latency(c?: Check) {
  return c?.responseTimeMs == null
    ? '–'
    : c.responseTimeMs.toLocaleString() + ' ms';
}
export function row(m: RecordData): Monitor {
  return {
    id: String(m.id),
    name: m.name,
    url: m.url,
    environment: m.environment,
    type: m.type,
    tags: m.tags,
    description: m.description,
    method: m.method,
    interval: m.intervalSeconds / 60,
    timeout: m.timeoutMs,
    low: m.expectedStatusMin,
    high: m.expectedStatusMax,
    threshold: m.failureThreshold,
    consecutiveFailures: m.consecutiveFailures,
    alertsEnabled: m.alertsEnabled ?? true,
    status: !m.isActive
      ? 'Paused'
      : m.status === 'UP'
        ? 'Up'
        : m.status === 'DOWN'
          ? 'Down'
          : 'Pending',
    lastCheckedAt: m.lastCheckedAt,
    checked: timestamp(m.lastCheckedAt),
    created: new Date(m.createdAt).toLocaleDateString(),
    response: '–',
  };
}
export function useMonitors() {
  return useQuery({
    queryKey: queryKeys.monitors,
    queryFn: async ({ signal }) => {
      return (await api.monitors(1, 20, signal)).map(row);
    },
    staleTime: 60000,
    refetchInterval: 60000,
  });
}
export function useMonitor(id?: string) {
  return useQuery({
    queryKey: queryKeys.monitor(id ?? ''),
    queryFn: ({ signal }) => api.monitor(Number(id), signal),
    enabled: !!id && /^[1-9]\d*$/.test(id),
    staleTime: 60000,
    refetchInterval: 60000,
  });
}
export function useChecks(id: string, page = 1) {
  return useQuery({
    queryKey: queryKeys.checks(id, page),
    queryFn: ({ signal }) => api.checks(Number(id), page, 20, signal),
    staleTime: 60000,
    refetchInterval: page === 1 ? 60000 : false,
  });
}

export function updateMonitor(
  client: QueryClient,
  id: string,
  record?: RecordData
) {
  void client.cancelQueries({ queryKey: queryKeys.monitors });
  void client.cancelQueries({ queryKey: queryKeys.monitor(id) });
  if (record) void client.invalidateQueries({ queryKey: ['analytics', id] });
  else client.removeQueries({ queryKey: ['analytics', id] });
  if (record) client.setQueryData(queryKeys.monitor(id), record);
  else {
    client.removeQueries({ queryKey: queryKeys.monitor(id) });
    client.removeQueries({ queryKey: queryKeys.checks(id) });
    client.removeQueries({ queryKey: queryKeys.check(id) });
  }
  client.setQueryData<Monitor[]>(queryKeys.monitors, (old) => {
    if (!old) return undefined;
    if (!record) return old.filter((m) => m.id !== id);
    const updated = row(record);
    return old.some((m) => m.id === id)
      ? old.map((m) => (m.id === id ? updated : m))
      : [updated, ...old];
  });
}
export function analyticsOptions(id: string, range: AnalyticsRange) {
  return queryOptions({
    queryKey: ['analytics', id, range],
    queryFn: ({ signal }) => api.analytics(Number(id), range, signal),
    staleTime: 60000,
    refetchInterval: 60000,
    retry: false,
  });
}

export function dashboardRange(value: string | null): AnalyticsRange {
  return value === '7d' || value === '30d' ? value : '24h';
}
