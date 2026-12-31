import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMonitors, updateMonitor } from '@/hooks/useMonitors';
import { api } from '@/api/sentinel';
import { queryKeys } from '@/lib/queryKeys';
import { Skeleton, Stats, Tabs, Add } from '@/components/Monitoring';
import MonitorTable from '@/components/Monitoring/MonitorTable';
import EmptyState from '@/components/Base/EmptyState';
import ErrorState from '@/components/Base/ErrorState';
import RefreshIndicator from '@/components/Base/RefreshIndicator';
import ConfirmDialog from '@/components/Base/ConfirmDialog';
import StatusBadge, { type StatusValue } from '@/components/Base/StatusBadge';
import { formatLatency, formatUptime } from '@/utils/format.utils';
import { useMonitorStore } from '@/stores/useMonitorStore';
import { ApiError } from '@/utils/api-error.utils';
import type { Monitor } from '@/constants/monitors.constant';

const STATES = ['All', 'Up', 'Down', 'Paused', 'Pending'] as const;

function toBadgeStatus(status: Monitor['status']): StatusValue {
  if (status === 'Up') return 'UP';
  if (status === 'Down') return 'DOWN';
  if (status === 'Paused') return 'PAUSED';
  return 'PENDING';
}

export default function Monitors() {
  const result = useMonitors();
  const client = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [deleteTarget, setDeleteTarget] = useState<Monitor | null>(null);
  const [pauseTarget, setPauseTarget] = useState<Monitor | null>(null);

  const query = searchParams.get('q') ?? '';
  const statusParam = searchParams.get('status') ?? 'All';
  const sortParam = searchParams.get('sort') ?? 'name';
  const pageParam = Math.max(0, Number(searchParams.get('page') ?? 0) || 0);

  const filterIndex = Math.max(
    0,
    STATES.findIndex((s) => s.toLowerCase() === statusParam.toLowerCase())
  );

  const updateParam = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([k, v]) => {
      if (!v) next.delete(k);
      else next.set(k, v);
    });
    setSearchParams(next, { replace: true });
  };

  const togglePause = useMutation({
    mutationFn: (m: Monitor) =>
      m.status === 'Paused'
        ? api.resume(Number(m.id))
        : api.pause(Number(m.id)),
    onSuccess: (updated) => {
      setPauseTarget(null);
      updateMonitor(client, String(updated.id), updated);
      void client.invalidateQueries({ queryKey: queryKeys.monitors });
      void client.invalidateQueries({ queryKey: queryKeys.monitor(updated.id) });
      useMonitorStore.setState({
        notice: updated.isActive ? 'Monitor resumed.' : 'Monitor paused.',
      });
    },
    onError: (err) => {
      setPauseTarget(null);
      if (err instanceof ApiError && err.type === 'cancelled') return;
      useMonitorStore.setState({
        notice: err instanceof Error ? err.message : 'Action failed.',
      });
    },
  });

  const checkNow = useMutation({
    mutationFn: (m: Monitor) => api.checkNow(Number(m.id)),
    onSuccess: ({ monitor }) => {
      updateMonitor(client, String(monitor.id), monitor);
      useMonitorStore.setState({ notice: 'Check completed.' });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.type === 'cancelled') return;
      useMonitorStore.setState({
        notice: err instanceof Error ? err.message : 'Check failed.',
      });
    },
  });

  const remove = useMutation({
    mutationFn: (m: Monitor) => api.deleteMonitor(Number(m.id)),
    onSuccess: (_data, m) => {
      updateMonitor(client, m.id);
      setDeleteTarget(null);
      useMonitorStore.setState({ notice: 'Monitor deleted.' });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.type === 'cancelled') return;
      useMonitorStore.setState({
        notice: err instanceof Error ? err.message : 'Delete failed.',
      });
    },
  });

  const rows = useMemo(() => result.data ?? [], [result.data]);
  const matches = useMemo(
    () =>
      rows.filter((m) =>
        (m.name + ' ' + m.url).toLowerCase().includes(query.trim().toLowerCase())
      ),
    [rows, query]
  );
  const filtered = useMemo(() => {
    const list = matches.filter(
      (m) => !filterIndex || m.status === STATES[filterIndex]
    );
    return [...list].sort((a, b) =>
      sortParam === 'interval'
        ? a.interval - b.interval
        : a.name.localeCompare(b.name)
    );
  }, [matches, filterIndex, sortParam]);

  if (result.isLoading) return <Skeleton />;
  const visibleError =
    result.error instanceof ApiError && result.error.type === 'cancelled'
      ? null
      : result.error;
  if (visibleError) {
    return (
      <ErrorState
        title="Couldn’t load monitors"
        error={visibleError}
        retrying={result.isFetching}
        onRetry={() => void result.refetch()}
      />
    );
  }

  const start =
    Math.min(pageParam, Math.max(0, Math.ceil(filtered.length / 10) - 1)) * 10;
  const pageRows = filtered.slice(start, start + 10);
  const count = (s: Monitor['status']) =>
    rows.filter((m) => m.status === s).length;

  return (
    <>
      <header className="heading between">
        <div>
          <h1>Monitors</h1>
          <div className="flex items-center gap-3">
            <p>
              {rows.length} monitors,{' '}
              {rows.filter((m) => m.status !== 'Paused').length} active
            </p>
            <RefreshIndicator active={result.isFetching && !result.isLoading} />
          </div>
        </div>
        <Add />
      </header>

      {rows.length > 0 && (
        <Stats
          items={[
            ['Total', rows.length, ''],
            ['Healthy', count('Up'), 'green'],
            ['Down', count('Down'), 'red'],
            ['Paused', count('Paused'), 'gold'],
            ['Pending', count('Pending'), ''],
          ]}
        />
      )}

      <div className="between filters flex-wrap gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            placeholder="Search by name or URL"
            aria-label="Search by name or URL"
            value={query}
            onChange={(e) =>
              updateParam({ q: e.target.value || null, page: null })
            }
          />
          <select
            aria-label="Sort monitors"
            value={sortParam}
            onChange={(e) => updateParam({ sort: e.target.value, page: null })}
          >
            <option value="name">Sort: Name</option>
            <option value="interval">Sort: Interval</option>
          </select>
        </div>
        <Tabs
          items={STATES.map(
            (s, i) =>
              s + ' ' + matches.filter((m) => !i || m.status === s).length
          )}
          index={filterIndex}
          change={(n) =>
            updateParam({
              status: n === 0 ? null : STATES[n],
              page: null,
            })
          }
        />
      </div>

      {pageRows.length ? (
        <>
          <div className="hidden md:block">
            <MonitorTable rows={pageRows} />
          </div>
          <div className="space-y-3 md:hidden">
            {pageRows.map((m) => (
              <article key={m.id} className="panel pad stack">
                <div className="between">
                  <StatusBadge status={toBadgeStatus(m.status)} />
                  <span className="text-xs text-gray-500">
                    Every {m.interval}m
                  </span>
                </div>
                <div>
                  <Link to={`/monitors/${m.id}`} className="font-semibold">
                    {m.name}
                  </Link>
                  <p className="truncate text-xs text-gray-500">{m.url}</p>
                  {m.consecutiveFailures !== undefined &&
                    m.consecutiveFailures > 0 &&
                    m.consecutiveFailures < m.threshold && (
                      <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">
                        {m.consecutiveFailures}/{m.threshold} consecutive
                        failures
                      </p>
                    )}
                </div>
                <div className="flex gap-4 text-xs text-gray-600 dark:text-gray-400">
                  <span>Uptime: {formatUptime(null)}</span>
                  <span>Latency: {formatLatency(null)}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link className="btn tiny" to={`/monitors/${m.id}`}>
                    View
                  </Link>
                  <Link className="btn tiny" to={`/monitors/${m.id}/edit`}>
                    Edit
                  </Link>
                  <button
                    type="button"
                    className="btn tiny"
                    disabled={checkNow.isPending}
                    onClick={() => checkNow.mutate(m)}
                  >
                    Check now
                  </button>
                  <button
                    type="button"
                    className="btn tiny"
                    disabled={togglePause.isPending}
                    onClick={() =>
                      m.status === 'Paused'
                        ? togglePause.mutate(m)
                        : setPauseTarget(m)
                    }
                  >
                    {m.status === 'Paused' ? 'Resume' : 'Pause'}
                  </button>
                  <button
                    type="button"
                    className="btn tiny"
                    onClick={() => setDeleteTarget(m)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>

          <small className="between mt-4">
            Showing {start + 1}–{Math.min(filtered.length, start + 10)} of{' '}
            {filtered.length}
            <span className="actions">
              <button
                className="btn tiny"
                disabled={!start}
                onClick={() =>
                  updateParam({
                    page: start / 10 - 1 > 0 ? String(start / 10 - 1) : null,
                  })
                }
              >
                Previous
              </button>
              <button
                className="btn tiny"
                disabled={start + 10 >= filtered.length}
                onClick={() => updateParam({ page: String(start / 10 + 1) })}
              >
                Next
              </button>
            </span>
          </small>
        </>
      ) : rows.length ? (
        <EmptyState
          title="No matching monitors"
          description="Try clearing your search or status filter."
          action={
            <button
              className="btn"
              onClick={() =>
                updateParam({ q: null, status: null, page: null })
              }
            >
              Clear filters
            </button>
          }
        />
      ) : (
        <EmptyState
          title="No monitors yet"
          description="Add your first endpoint to start checking uptime and latency."
          action={<Add />}
        />
      )}

      <ConfirmDialog
        open={!!pauseTarget}
        title="Pause monitoring?"
        description={
          pauseTarget
            ? `Scheduled checks for ${pauseTarget.name} will stop until you resume. Pausing never marks an open incident as recovered.`
            : ''
        }
        confirmLabel="Pause"
        pending={togglePause.isPending}
        onCancel={() => setPauseTarget(null)}
        onConfirm={() => {
          if (pauseTarget) togglePause.mutate(pauseTarget);
        }}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete monitor"
        description={
          deleteTarget
            ? `Delete "${deleteTarget.name}" and its check history? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        destructive
        pending={remove.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) remove.mutate(deleteTarget);
        }}
      />
    </>
  );
}
