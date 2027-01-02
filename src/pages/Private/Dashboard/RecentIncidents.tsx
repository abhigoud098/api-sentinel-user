import { useQuery } from '@tanstack/react-query';
import { api } from '@/api/sentinel';
import type { Incident } from '@/api/contracts';
import { timestamp } from '@/hooks/useMonitors';
import type { Monitor } from '@/constants/monitors.constant';

function duration(item: Incident, now: number) {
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

export default function RecentIncidents({ rows }: { rows: Monitor[] }) {
  const query = useQuery({
    queryKey: ['incidents', 'recent', 5],
    queryFn: ({ signal }) => api.recentIncidents(signal),
    refetchInterval: 60000,
  });
  if (query.isPending) return <p className="text-xs">Loading incidents...</p>;
  if (query.isError)
    return (
      <p className="text-xs" role="alert">
        Could not load incidents.{' '}
        <button
          className="text-violet-700"
          onClick={() => void query.refetch()}
        >
          Retry
        </button>
      </p>
    );
  if (!query.data.length)
    return <p className="mt-2 text-xs text-[#505575]">No data</p>;
  return (
    <ul className="mt-1 max-h-36 divide-y divide-[#eceff9] overflow-y-auto text-[11px]">
      {query.data.map((item) => (
        <li
          key={item.id}
          className="flex items-center justify-between gap-2 py-1"
        >
          <div className="min-w-0">
            <strong className="block truncate">
              {rows.find((m) => m.id === String(item.monitorId))?.name ??
                'Monitor #' + item.monitorId}
            </strong>
            <time dateTime={item.startedAt} className="text-[#505575]">
              {timestamp(item.startedAt)}
            </time>
          </div>
          <div className="text-right">
            <span
              className={
                item.status === 'OPEN' ? 'text-red-600' : 'text-green-700'
              }
            >
              {item.status === 'OPEN' ? 'Open' : 'Resolved'}
            </span>
            <div>{duration(item, query.dataUpdatedAt)}</div>
          </div>
        </li>
      ))}
    </ul>
  );
}
