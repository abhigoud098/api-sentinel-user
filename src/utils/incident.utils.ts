import type { Incident } from '@/api/contracts';
export function duration(item: Incident, now: number) {
  const seconds =
    item.status === 'OPEN'
      ? Math.max(0, Math.floor((now - Date.parse(item.startedAt)) / 1000))
      : item.durationSeconds;
  if (seconds == null || !Number.isFinite(seconds)) return 'No data';
  if (seconds < 60) return seconds + 's';
  if (seconds < 3600)
    return Math.floor(seconds / 60) + 'm ' + (seconds % 60) + 's';
  return (
    Math.floor(seconds / 3600) + 'h ' + Math.floor((seconds % 3600) / 60) + 'm'
  );
}

export function filterIncidents(
  items: Incident[],
  monitors: Map<number, { name: string; url: string }>,
  params: URLSearchParams,
  now: number
) {
  const range = params.get('range');
  const days =
    range === '24h' ? 1 : range === '7d' ? 7 : range === '30d' ? 30 : null;
  const status = params.get('status');
  const search = params.get('q')?.trim().toLowerCase() ?? '';
  return items.filter((item) => {
    if (status && item.status !== status) return false;
    if (
      days &&
      item.status !== 'OPEN' &&
      Date.parse(item.startedAt) < now - days * 86400000
    )
      return false;
    const m = monitors.get(item.monitorId);
    return [
      'INC-' + item.id,
      m?.name,
      m?.url,
      item.lastErrorType,
      item.lastErrorType?.replaceAll('_', ' '),
      item.status,
    ]
      .join(' ')
      .toLowerCase()
      .includes(search);
  });
}
export function endpoint(url?: string) {
  if (!url) return '';
  try {
    return new URL(url).pathname;
  } catch {
    return url;
  }
}
export function detected(value: string) {
  return new Date(value).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
