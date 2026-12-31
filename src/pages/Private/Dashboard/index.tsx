import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMonitors } from '@/hooks/useMonitors';
import { useAuth } from '@/hooks/useAuth';
import { Stats, Add, Skeleton } from '@/components/Monitoring';
import MonitorTable from '@/components/Monitoring/MonitorTable';
import ErrorState from '@/components/Base/ErrorState';
import RefreshIndicator from '@/components/Base/RefreshIndicator';
import { formatUptime } from '@/utils/format.utils';
import { ApiError } from '@/utils/api-error.utils';
import { ROUTES } from '@/constants';
import type { Monitor } from '@/constants/monitors.constant';

const STATUS_ORDER: Record<Monitor['status'], number> = {
  Down: 0,
  Pending: 1,
  Up: 2,
  Paused: 3,
};

export default function Dashboard() {
  const query = useMonitors();
  const { user } = useAuth();
  const [page, set] = useState(0);

  const rows = useMemo(() => query.data ?? [], [query.data]);
  const sortedRows = useMemo(
    () =>
      [...rows].sort(
        (a, b) =>
          STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
          a.name.localeCompare(b.name)
      ),
    [rows]
  );

  const count = (status: Monitor['status']) =>
    rows.filter((m) => m.status === status).length;
  const start =
    Math.min(page, Math.max(0, Math.ceil(sortedRows.length / 10) - 1)) * 10;

  const visibleError =
    query.error instanceof ApiError && query.error.type === 'cancelled'
      ? null
      : query.error;

  const summaryCards = [
    { label: 'Total', value: rows.length, to: ROUTES.MONITORS, tone: '' },
    {
      label: 'Healthy',
      value: count('Up'),
      to: `${ROUTES.MONITORS}?status=Up`,
      tone: 'green',
    },
    {
      label: 'Down',
      value: count('Down'),
      to: `${ROUTES.MONITORS}?status=Down`,
      tone: 'red',
    },
    {
      label: 'Paused',
      value: count('Paused'),
      to: `${ROUTES.MONITORS}?status=Paused`,
      tone: 'gold',
    },
    {
      label: 'Pending',
      value: count('Pending'),
      to: `${ROUTES.MONITORS}?status=Pending`,
      tone: '',
    },
  ];

  return (
    <>
      <header className="between heading">
        <div>
          <h1>Overview</h1>
          <div className="flex items-center gap-3">
            {query.data && (
              <p className="wideOnly">
                Last updated {new Date(query.dataUpdatedAt).toLocaleTimeString()}
              </p>
            )}
            <RefreshIndicator active={query.isFetching && !query.isLoading} />
          </div>
        </div>
        <div className="actions flex-wrap">
          <Link className="btn wideOnly" to={ROUTES.MONITORS}>
            All monitors
          </Link>
          <button
            className="btn wideOnly"
            disabled={query.isFetching}
            onClick={() => query.refetch()}
          >
            Refresh
          </button>
          <Add />
        </div>
      </header>

      {query.isLoading ? (
        <Skeleton />
      ) : visibleError ? (
        <ErrorState
          title="Couldn’t load monitors"
          error={visibleError}
          retrying={query.isFetching}
          onRetry={() => void query.refetch()}
        />
      ) : !rows.length ? (
        <section className="panel pad stack">
          <div>
            <h2 className="text-xl font-semibold">
              {user?.name || user?.email
                ? `Welcome, ${user.name || user.email}`
                : 'Welcome'}
            </h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
              API Sentinel monitors your HTTP endpoints on a schedule and records
              every check, latency measurement, and outage.
            </p>
          </div>
          <Stats
            items={[
              ['Total', 0, ''],
              ['Healthy', 0, 'green'],
              ['Down', 0, 'red'],
              ['Open incidents', 0, 'gold'],
            ]}
          />
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Overall uptime: <strong>{formatUptime(null)}</strong>
          </p>
          <div>
            <Link className="btn primary" to={ROUTES.NEW_MONITOR}>
              Create Your First Monitor
            </Link>
          </div>
        </section>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {summaryCards.map((card) => (
              <Link
                key={card.label}
                to={card.to}
                className="panel pad block transition hover:border-gray-400 dark:hover:border-gray-600"
              >
                <span className="text-xs text-gray-600 dark:text-gray-400">
                  {card.label}
                </span>
                <div className={`mt-1 text-2xl font-bold ${card.tone}`}>
                  {card.value}
                </div>
              </Link>
            ))}
          </div>

          <section className="stack">
            <div className="between">
              <h2>Monitor health</h2>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                Sorted with Down first
              </span>
            </div>
            <MonitorTable overview rows={sortedRows.slice(start, start + 10)} />
            {sortedRows.length > 10 && (
              <div className="between">
                <button
                  className="btn"
                  disabled={!start}
                  onClick={() => set(start / 10 - 1)}
                >
                  Previous
                </button>
                <button
                  className="btn"
                  disabled={start + 10 >= sortedRows.length}
                  onClick={() => set(start / 10 + 1)}
                >
                  Next
                </button>
              </div>
            )}
          </section>
        </>
      )}
    </>
  );
}
