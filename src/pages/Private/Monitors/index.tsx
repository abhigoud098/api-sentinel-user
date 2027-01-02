import { storeDetails } from '../MonitorForm/details';
import {
  Funnel,
  Layers,
  ArrowDownWideNarrow,
  ChevronDown,
  Activity,
  CheckCircle2,
  TriangleAlert,
  Zap,
  Box,
  LayoutGrid,
  List,
  Search,
  Plus,
  Upload,
  Clock,
  EllipsisVertical,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { Trend } from '@/components/Monitoring/Analytics';
import RelativeTime from '@/components/Base/RelativeTime';
import './monitoring.css';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQueries, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  useMonitors,
  updateMonitor,
  analyticsOptions,
} from '@/hooks/useMonitors';
import { api } from '@/api/sentinel';
import { queryKeys } from '@/lib/queryKeys';
import { Skeleton, Add } from '@/components/Monitoring';
import EmptyState from '@/components/Base/EmptyState';
import ErrorState from '@/components/Base/ErrorState';
import ConfirmDialog from '@/components/Base/ConfirmDialog';
import { formatLatency, formatUptime } from '@/utils/format.utils';
import { useMonitorStore } from '@/stores/useMonitorStore';
import { ApiError } from '@/utils/api-error.utils';
import type { Monitor } from '@/constants/monitors.constant';

const STATES = ['All', 'Up', 'Down', 'Paused', 'Pending'] as const;

export default function Monitors() {
  const result = useMonitors();
  const client = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [deleteTarget, setDeleteTarget] = useState<Monitor | null>(null);
  const [pauseTarget, setPauseTarget] = useState<Monitor | null>(null);

  const query = searchParams.get('q') ?? '';
  const statusParam = searchParams.get('status') ?? 'All';
  const sortParam = searchParams.get('sort') ?? 'latest';
  const pageParam = Math.max(
    0,
    parseInt(searchParams.get('page') ?? '0', 10) || 0
  );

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
      void client.invalidateQueries({
        queryKey: queryKeys.monitor(updated.id),
      });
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
      storeDetails(m.id);
      setDeleteTarget(null);
      useMonitorStore.setState({ notice: 'Monitor deleted.' });
    },
    onError: (err) => {
      setDeleteTarget(null);
      useMonitorStore.setState({
        notice: err instanceof Error ? err.message : 'Delete failed.',
      });
    },
  });

  const rows = useMemo(() => result.data ?? [], [result.data]);
  const matches = useMemo(
    () =>
      rows.filter((m) =>
        (m.name + ' ' + m.url + ' ' + m.method)
          .toLowerCase()
          .includes(query.trim().toLowerCase())
      ),
    [rows, query]
  );
  const method = searchParams.get('method') || '';
  const listView = searchParams.get('view') === 'list';
  const analytics = useQueries({
    queries: rows.map((m) => analyticsOptions(m.id, '24h')),
  });
  const byId = new Map(rows.map((m, i) => [m.id, analytics[i]]));
  const filtered = useMemo(() => {
    const list = matches.filter(
      (m) =>
        (!filterIndex || m.status === STATES[filterIndex]) &&
        (!method || method === m.method)
    );
    return [...list].sort((a, b) =>
      sortParam === 'interval'
        ? a.interval - b.interval
        : sortParam === 'latest'
          ? Date.parse(b.lastCheckedAt ?? '1970') -
            Date.parse(a.lastCheckedAt ?? '1970')
          : a.name.localeCompare(b.name)
    );
  }, [matches, filterIndex, sortParam, method]);

  if (result.isLoading) return <Skeleton />;
  const visibleError =
    result.error instanceof ApiError && result.error.type === 'cancelled'
      ? null
      : result.error;
  if (visibleError) {
    return (
      <ErrorState
        title="Could not load monitors"
        error={visibleError}
        retrying={result.isFetching}
        onRetry={() => void result.refetch()}
      />
    );
  }

  const pages = Math.ceil(filtered.length / 6);
  const page = Math.min(pageParam, Math.max(0, pages - 1));
  const start = page * 6;
  const count = (status: Monitor['status']) =>
    rows.filter((m) => m.status === status).length;
  const samples = analytics.reduce(
    (n, q) => n + (q.data?.successfulChecks ?? 0),
    0
  );
  const total = analytics.reduce(
    (n, q) =>
      n + (q.data?.averageLatencyMs ?? 0) * (q.data?.successfulChecks ?? 0),
    0
  );
  const average = analytics.some((q) => q.isError)
    ? 'Unavailable'
    : analytics.some((q) => q.isPending)
      ? '...'
      : formatLatency(samples ? total / samples : null);
  const checks = analytics.reduce((n, q) => n + (q.data?.totalChecks ?? 0), 0);
  const complete = analytics.every((q) => q.isSuccess);
  const stats = [
    [
      'Total Monitors',
      rows.length,
      Activity,
      'green',
      count('Paused') + ' paused',
    ],
    [
      'Healthy',
      count('Up'),
      CheckCircle2,
      'green',
      complete && checks
        ? ((100 * samples) / checks).toFixed(1) + '% uptime'
        : count('Pending') + ' pending',
    ],
    [
      'Down',
      count('Down'),
      TriangleAlert,
      'red',
      complete ? checks - samples + ' failed checks' : 'Current status',
    ],
    ['Avg. Response Time', average, Zap, 'purple', 'Last 24 hours'],
  ] as const;
  const busy = togglePause.isPending || checkNow.isPending || remove.isPending;
  return (
    <div className="monitoring">
      <header className="flex flex-wrap items-center gap-3">
        <div className="mr-auto flex items-center gap-4">
          <span className="grid size-[52px] shrink-0 place-items-center rounded-[15px] bg-[#e9e3ff] text-[#7136ff]">
            <Activity size={32} strokeWidth={2.2} aria-hidden />
          </span>
          <div className="monitor-title">
            <h1>Monitoring</h1>
            <p>Manage and track the health and performance of your APIs.</p>
          </div>
        </div>
        <Link className="btn gap-2" to="/monitors/new?import=json">
          <Upload size={16} />
          Import API
        </Link>
        <Link className="btn gap-2 primary" to="/monitors/new">
          <Plus size={18} />
          Add Monitor
        </Link>
      </header>
      <div className="monitor-stats">
        {stats.map(([label, value, Icon, color, hint]) => (
          <section className="surface flex items-start gap-3" key={label}>
            <span className={'tile ' + color}>
              <Icon size={20} aria-hidden strokeWidth={2.3} />
            </span>
            <div>
              {label}
              <strong className="block text-xl">{value}</strong>
              <span className={'stat-hint ' + color}>{hint}</span>
            </div>
          </section>
        ))}
      </div>
      <div className="tools flex flex-wrap items-center gap-3">
        <div className="relative min-w-48 flex-1">
          <Search
            className="absolute top-1/2 -translate-y-1/2 left-3"
            size={15}
          />
          <input
            aria-label="Search monitors"
            style={{ paddingLeft: 35 }}
            placeholder="Search monitors by name, URL or method..."
            value={query}
            onChange={(e) => updateParam({ q: e.target.value, page: null })}
          />
        </div>
        <div className="filter filter-Status">
          <Funnel size={15} aria-hidden />
          <select
            aria-label="Status"
            value={STATES[filterIndex]}
            onChange={(e) =>
              updateParam({ status: e.target.value, page: null })
            }
          >
            {STATES.map((v) => (
              <option key={v} value={v}>
                {v === 'All' ? 'All Status' : v === 'Up' ? 'Healthy' : v}
              </option>
            ))}
          </select>
          <ChevronDown size={13} aria-hidden />
        </div>
        <div className="filter filter-Method">
          <Layers size={15} aria-hidden />
          <select
            aria-label="Method"
            value={method}
            onChange={(e) =>
              updateParam({ method: e.target.value, page: null })
            }
          >
            <option value="">All Methods</option>
            <option>GET</option>
            <option>HEAD</option>
          </select>
          <ChevronDown size={13} aria-hidden />
        </div>
        <div className="filter filter-Sort">
          <ArrowDownWideNarrow size={15} aria-hidden />
          <select
            aria-label="Sort"
            value={sortParam}
            onChange={(e) => updateParam({ sort: e.target.value, page: null })}
          >
            <option value="latest">Last Check (Latest)</option>
            <option value="name">Name</option>
            <option value="interval">Check interval</option>
          </select>
          <ChevronDown size={13} aria-hidden />
        </div>
        <div className="view-options">
          {[LayoutGrid, List].map((Icon, i) => (
            <button
              key={i}
              aria-label={i ? 'List view' : 'Grid view'}
              aria-pressed={listView === !!i}
              onClick={() => updateParam({ view: i ? 'list' : null })}
            >
              <Icon size={17} />
            </button>
          ))}
        </div>
      </div>
      {filtered.length ? (
        <>
          <div className={listView ? 'cards rows' : 'cards'}>
            {filtered.slice(start, start + 6).map((m) => {
              const q = byId.get(m.id)!;
              const data = q.data;
              const active = m.status !== 'Paused';
              const path = '/monitors/' + m.id;
              const color =
                m.status === 'Up'
                  ? 'green'
                  : m.status === 'Down'
                    ? 'red'
                    : 'purple';
              return (
                <article key={m.id} className={'surface ' + color}>
                  <div className="flex min-w-0 items-start gap-2">
                    <span className="tile purple">
                      <Box size={19} />
                    </span>
                    <Link className="min-w-0 flex-1" to={path}>
                      <strong className="block truncate text-sm" title={m.name}>
                        {m.name}
                      </strong>
                      <span className="block truncate" title={m.url}>
                        <b className="mr-2 rounded bg-blue-100 px-1 text-blue-700">
                          {m.method}
                        </b>
                        {m.url}
                      </span>
                    </Link>
                    <span className="state">
                      &bull; {m.status === 'Up' ? 'Healthy' : m.status}
                    </span>
                    <details
                      onBlur={(e) => {
                        if (!e.currentTarget.contains(e.relatedTarget))
                          e.currentTarget.open = false;
                      }}
                    >
                      <summary aria-label={'Actions for ' + m.name}>
                        <EllipsisVertical size={17} />
                      </summary>
                      <div className="surface">
                        <Link to={path}>Analytics</Link>
                        <Link to={path + '/edit'}>Edit</Link>
                        <button
                          disabled={busy || !active}
                          onClick={() => checkNow.mutate(m)}
                        >
                          Check now
                        </button>
                        <button
                          disabled={busy}
                          className="text-red-500"
                          onClick={(e) => {
                            e.currentTarget.closest('details')!.open = false;
                            setDeleteTarget(m);
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </details>
                  </div>
                  <div className="metrics" title="Last 24 hours">
                    <span>
                      Uptime<b>{formatUptime(data?.uptimePercent)}</b>
                    </span>
                    <span>
                      Response Time
                      <b>{formatLatency(data?.averageLatencyMs)}</b>
                    </span>
                    <span>
                      Error Rate
                      <b
                        className={
                          data?.failedChecks
                            ? 'text-red-500'
                            : 'text-emerald-600'
                        }
                      >
                        {formatUptime(
                          data?.totalChecks
                            ? (100 * data.failedChecks) / data.totalChecks
                            : null
                        )}
                      </b>
                    </span>
                  </div>
                  <div className="h-9">
                    {q.isError ? (
                      <button onClick={() => void q.refetch()}>
                        Analytics unavailable. Retry
                      </button>
                    ) : q.isPending ? (
                      'Loading analytics...'
                    ) : (
                      <Trend data={data} />
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock size={13} /> Last check:{' '}
                    <RelativeTime value={m.lastCheckedAt} />
                    <button
                      role="switch"
                      aria-checked={active}
                      aria-label={(active ? 'Pause ' : 'Resume ') + m.name}
                      disabled={busy}
                      onClick={() =>
                        active ? setPauseTarget(m) : togglePause.mutate(m)
                      }
                    />
                  </div>
                </article>
              );
            })}
          </div>
          <div className="flex items-center gap-2">
            <span className="mr-auto">
              Showing {start + 1} &ndash; {Math.min(start + 6, filtered.length)}{' '}
              of {filtered.length} monitors
            </span>
            <button
              aria-label="Previous page"
              disabled={!page}
              onClick={() => updateParam({ page: String(page - 1) })}
            >
              <ChevronLeft />
            </button>
            {Array.from({ length: pages }, (_, i) => (
              <button
                key={i}
                className={i === page ? 'btn primary' : 'btn'}
                aria-current={i === page ? 'page' : undefined}
                onClick={() => updateParam({ page: String(i) })}
              >
                {i + 1}
              </button>
            ))}
            <button
              aria-label="Next page"
              disabled={page + 1 >= pages}
              onClick={() => updateParam({ page: String(page + 1) })}
            >
              <ChevronRight />
            </button>
          </div>
        </>
      ) : rows.length ? (
        <EmptyState
          title="No matching monitors"
          description="Try clearing your search or status filter."
          action={
            <button
              className="btn"
              onClick={() =>
                updateParam({ q: null, method: null, status: null, page: null })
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
            ? `Delete "${deleteTarget.name}" and its checks and incidents? This cannot be undone.`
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
    </div>
  );
}
