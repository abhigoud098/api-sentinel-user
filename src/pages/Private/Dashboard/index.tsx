import { useQueries } from '@tanstack/react-query';
import UptimeChart from './UptimeChart';
import RecentIncidents from './RecentIncidents';
import { aggregate, uptime } from './metrics';
import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Box,
  ChevronRight,
  CircleCheck,
  CloudUpload,
  Info,
  MoreVertical,
  PauseCircle,
  Plus,
  RefreshCw,
  TriangleAlert,
  Zap,
} from 'lucide-react';
import {
  useMonitors,
  analyticsOptions,
  dashboardRange,
} from '@/hooks/useMonitors';
import { PageSkeleton } from '@/components/Base/Skeleton';
import ErrorState from '@/components/Base/ErrorState';
import RefreshIndicator from '@/components/Base/RefreshIndicator';
import { formatLatency, formatUptime } from '@/utils/format.utils';
import { ApiError } from '@/utils/api-error.utils';
import { ROUTES } from '@/constants';
import type { Monitor } from '@/constants/monitors.constant';

const STATUS_ORDER: Record<Monitor['status'], number> = {
  Down: 0,
  Pending: 1,
  Up: 2,
  Paused: 3,
};

function getUrlPath(raw: string) {
  try {
    const u = new URL(raw);
    return `${u.pathname}${u.search}` || '/';
  } catch {
    return raw;
  }
}

function StatusPill({ status }: { status: Monitor['status'] }) {
  if (status === 'Up') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#e6f9ed] px-2 py-0.5 text-[11px] font-semibold text-[#15803d]">
        <CircleCheck className="h-3 w-3" />
        Healthy
      </span>
    );
  }
  if (status === 'Down') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#fee8e8] px-2 py-0.5 text-[11px] font-semibold text-[#dc2626]">
        <TriangleAlert className="h-3 w-3" />
        Down
      </span>
    );
  }
  if (status === 'Paused') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#fef3c7] px-2 py-0.5 text-[11px] font-semibold text-[#b45309]">
        <PauseCircle className="h-3 w-3" />
        Paused
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#eef0fa] px-2 py-0.5 text-[11px] font-semibold text-[#505575]">
      <Activity className="h-3 w-3" />
      Pending
    </span>
  );
}

function DonutChart({
  total,
  healthy,
  down,
  paused,
  pending,
}: {
  total: number | null;
  healthy: number;
  down: number;
  paused: number;
  pending: number;
}) {
  const r = 46;
  const c = 2 * Math.PI * r;
  const safeTotal = total || 1;
  const healthyLen = (healthy / safeTotal) * c;
  const downLen = (down / safeTotal) * c;
  const pausedLen = (paused / safeTotal) * c;
  const pendingLen = (pending / safeTotal) * c;

  return (
    <div className="relative h-[136px] w-[136px] shrink-0">
      <svg viewBox="0 0 116 116" className="h-full w-full -rotate-90">
        <circle
          cx="58"
          cy="58"
          r={r}
          fill="none"
          stroke="#e9ecf7"
          strokeWidth="15"
        />
        {total != null && total > 0 && (
          <>
            {healthy > 0 && (
              <circle
                cx="58"
                cy="58"
                r={r}
                fill="none"
                stroke="#7545EF"
                strokeWidth="15"
                strokeDasharray={`${healthyLen} ${c}`}
                strokeDashoffset={0}
              />
            )}
            {down > 0 && (
              <circle
                cx="58"
                cy="58"
                r={r}
                fill="none"
                stroke="#EF4444"
                strokeWidth="15"
                strokeDasharray={`${downLen} ${c}`}
                strokeDashoffset={-healthyLen}
              />
            )}
            {paused > 0 && (
              <circle
                cx="58"
                cy="58"
                r={r}
                fill="none"
                stroke="#F59E0B"
                strokeWidth="15"
                strokeDasharray={`${pausedLen} ${c}`}
                strokeDashoffset={-(healthyLen + downLen)}
              />
            )}
            {pending > 0 && (
              <circle
                cx="58"
                cy="58"
                r={r}
                fill="none"
                stroke="#CBD0E4"
                strokeWidth="15"
                strokeDasharray={`${pendingLen} ${c}`}
                strokeDashoffset={-(healthyLen + downLen + pausedLen)}
              />
            )}
          </>
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-tight">
        <span className="text-[26px] font-extrabold tracking-tight text-[#11152c]">
          {total ?? '--'}
        </span>
        <span className="text-[11px] font-medium text-[#505575]">Monitors</span>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const query = useMonitors();

  const rows = useMemo(() => query.data ?? [], [query.data]);

  const [params] = useSearchParams();
  const range = dashboardRange(params.get('range'));
  const results = useQueries({
    queries: rows.map((m) => analyticsOptions(m.id, range)),
  });
  const available = results.flatMap((q) => (q.isSuccess ? [q.data] : []));
  const summary = aggregate(available);
  const failed = results.filter((q) => q.isError).length;
  const fetching = query.isFetching || results.some((q) => q.isFetching);
  const byId = new Map(
    rows.map((row, i) => {
      const result = results[i];
      const fallback = result.isError ? 'Unavailable' : 'Loading...';
      return [
        row.id,
        {
          uptime: result.isSuccess
            ? formatUptime(uptime(result.data))
            : fallback,
          latency: result.isSuccess
            ? formatLatency(result.data.averageLatencyMs)
            : fallback,
        },
      ];
    })
  );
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

  const healthyCount = count('Up');
  const downCount = count('Down');
  const pausedCount = count('Paused');
  const pendingCount = count('Pending');

  const visibleError =
    query.error instanceof ApiError && query.error.type === 'cancelled'
      ? null
      : query.error;

  if (query.isLoading) {
    return <PageSkeleton />;
  }

  const hasError = !!visibleError;
  const message = hasError
    ? 'Unavailable'
    : results.some((q) => q.isPending)
      ? 'Loading...'
      : failed && !available.length
        ? 'Unavailable'
        : null;
  const displayValue = (n: number) => (hasError ? '–' : n);
  const healthyPct = hasError
    ? 'Unavailable'
    : rows.length
      ? `${((healthyCount / rows.length) * 100).toFixed(1)}% healthy`
      : 'No data';

  return (
    <div className="flex min-h-full shrink-0 flex-col gap-3">
      {visibleError && (
        <div className="shrink-0">
          <ErrorState
            title="Couldn’t load monitors"
            error={visibleError}
            retrying={query.isFetching}
            onRetry={() => void query.refetch()}
          />
        </div>
      )}

      {failed > 0 && (
        <div
          role="alert"
          className="rounded-xl bg-amber-50 px-4 py-2 text-xs text-amber-900"
        >
          Analytics unavailable for {failed} of {rows.length} monitors.{' '}
          {available.length
            ? 'Uptime and response time totals are incomplete.'
            : 'Totals are unavailable.'}{' '}
          <button
            className="font-bold underline"
            onClick={() =>
              results.forEach((q) => {
                if (q.isError) void q.refetch();
              })
            }
          >
            Retry
          </button>
        </div>
      )}
      {/* Row 1: 4 KPI Summary Cards */}
      <div className="grid shrink-0 grid-cols-2 gap-3 xl:grid-cols-4">
        <Link
          to={ROUTES.MONITORS}
          className="flex items-center gap-3 rounded-2xl border border-[#eceff9] bg-white px-4 py-3 no-underline shadow-[0_3px_14px_-8px_rgba(17,21,44,0.08)] transition hover:border-[#d3c8fa] hover:no-underline"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e6f9ed] text-[#16a34a]">
            <Activity className="h-[18px] w-[18px]" />
          </span>
          <div className="min-w-0 leading-tight">
            <div className="text-[11.5px] font-medium text-[#505575]">
              Total Monitors
            </div>
            <div className="mt-0.5 text-[20px] font-extrabold text-[#11152c]">
              {displayValue(rows.length)}
            </div>
            <div className="mt-0.5 text-[10.5px] font-semibold text-[#16a34a]">
              {hasError
                ? 'Retry to load'
                : `${rows.length - pausedCount} active`}
            </div>
          </div>
        </Link>

        <Link
          to={`${ROUTES.MONITORS}?status=Up`}
          className="flex items-center gap-3 rounded-2xl border border-[#eceff9] bg-white px-4 py-3 no-underline shadow-[0_3px_14px_-8px_rgba(17,21,44,0.08)] transition hover:border-[#d3c8fa] hover:no-underline"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e6f9ed] text-[#16a34a]">
            <CircleCheck className="h-[18px] w-[18px]" />
          </span>
          <div className="min-w-0 leading-tight">
            <div className="text-[11.5px] font-medium text-[#505575]">
              Healthy
            </div>
            <div className="mt-0.5 text-[20px] font-extrabold text-[#11152c]">
              {displayValue(healthyCount)}
            </div>
            <div className="mt-0.5 text-[10.5px] font-semibold text-[#16a34a]">
              {healthyPct}
            </div>
          </div>
        </Link>

        <Link
          to={`${ROUTES.MONITORS}?status=Down`}
          className="flex items-center gap-3 rounded-2xl border border-[#eceff9] bg-white px-4 py-3 no-underline shadow-[0_3px_14px_-8px_rgba(17,21,44,0.08)] transition hover:border-[#d3c8fa] hover:no-underline"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#fee8e8] text-[#ef4444]">
            <TriangleAlert className="h-[18px] w-[18px]" />
          </span>
          <div className="min-w-0 leading-tight">
            <div className="text-[11.5px] font-medium text-[#505575]">Down</div>
            <div className="mt-0.5 text-[20px] font-extrabold text-[#11152c]">
              {displayValue(downCount)}
            </div>
            <div className="mt-0.5 text-[10.5px] font-semibold text-[#ef4444]">
              {hasError
                ? 'Unavailable'
                : downCount > 0
                  ? `${downCount} failing`
                  : 'All clear'}
            </div>
          </div>
        </Link>

        <div className="flex items-center gap-3 rounded-2xl border border-[#eceff9] bg-white px-4 py-3 shadow-[0_3px_14px_-8px_rgba(17,21,44,0.08)]">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#efeaff] text-[#7545ef]">
            <Zap className="h-[18px] w-[18px]" />
          </span>
          <div className="min-w-0 leading-tight">
            <div className="text-[11.5px] font-medium text-[#505575]">
              Avg. Response Time
            </div>
            <div className="mt-0.5 text-[20px] font-extrabold text-[#11152c]">
              {message ?? formatLatency(summary.latency)}
            </div>
            <div className="mt-0.5 text-[10.5px] font-medium text-[#505575]">
              {hasError
                ? 'Unavailable'
                : `${pausedCount} paused · ${pendingCount} pending`}
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: API Uptime + Monitors by Status / Recent Incidents */}
      <div className="grid flex-1 grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        {/* API Uptime Card */}
        <section className="flex min-h-0 flex-col rounded-2xl border border-[#eceff9] bg-white p-4 shadow-[0_3px_14px_-8px_rgba(17,21,44,0.08)]">
          <div className="flex shrink-0 items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 text-[14.5px] font-bold text-[#11152c]">
                API Uptime
                <Info className="h-3.5 w-3.5 text-[#8c92b8]" />
              </div>
              <div className="text-[22px] font-extrabold leading-tight tracking-[-0.03em] text-[#11152c]">
                {message ?? formatUptime(summary.uptime)}
              </div>
            </div>
            <span className="rounded-xl border border-[#e4e7f4] bg-[#f8f8fc] px-2.5 py-1 text-xs text-[#505575]">
              Uptime ({range})
            </span>
          </div>
          <UptimeChart
            points={summary.points}
            range={range}
            message={message}
          />
        </section>

        {/* Right Stack: Monitors by Status + Recent Incidents */}
        <div className="flex flex-col gap-3">
          <section className="flex flex-1 flex-col justify-between rounded-2xl border border-[#eceff9] bg-white p-5 shadow-[0_3px_14px_-8px_rgba(17,21,44,0.08)]">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[15px] font-bold text-[#11152c]">
                  Monitors by Status
                </h2>
                <p className="text-[11.5px] text-[#505575]">
                  Live distribution across endpoints
                </p>
              </div>
              <Link
                to={ROUTES.MONITORS}
                className="text-[11.5px] font-semibold text-[#5424ea] no-underline hover:text-[#7545ef] hover:no-underline"
              >
                View All
              </Link>
            </div>

            <div className="my-auto flex items-center gap-6 py-3">
              <DonutChart
                total={hasError ? null : rows.length}
                healthy={hasError ? 0 : healthyCount}
                down={hasError ? 0 : downCount}
                paused={hasError ? 0 : pausedCount}
                pending={hasError ? 0 : pendingCount}
              />
              <div className="min-w-[130px] flex-1 space-y-2 text-[12.5px]">
                {[
                  {
                    label: 'Healthy',
                    value: displayValue(healthyCount),
                    dot: 'bg-[#7545ef]',
                  },
                  {
                    label: 'Down',
                    value: displayValue(downCount),
                    dot: 'bg-[#ef4444]',
                  },
                  {
                    label: 'Paused',
                    value: displayValue(pausedCount),
                    dot: 'bg-[#f59e0b]',
                  },
                  {
                    label: 'Pending',
                    value: displayValue(pendingCount),
                    dot: 'bg-[#cbd0e4]',
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between rounded-lg bg-[#f7f8fd] px-3 py-1.5"
                  >
                    <span className="inline-flex items-center gap-2 font-medium text-[#505575]">
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${item.dot}`}
                      />
                      {item.label}
                    </span>
                    <strong className="font-bold text-[#11152c]">
                      {item.value}
                    </strong>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="flex flex-col justify-center rounded-2xl border border-[#eceff9] bg-white px-4 py-3 shadow-[0_3px_14px_-8px_rgba(17,21,44,0.08)]">
            <div className="flex items-center justify-between">
              <h2 className="text-[14.5px] font-bold text-[#11152c]">
                Recent Incidents
              </h2>
              <Link
                to={ROUTES.INCIDENTS}
                className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#5424ea] no-underline hover:text-[#7545ef] hover:no-underline"
              >
                View All
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <RecentIncidents rows={rows} />
          </section>
        </div>
      </div>

      {/* Row 3: Monitors Overview + Quick Actions */}
      <div className="grid shrink-0 grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <section className="overflow-hidden rounded-2xl border border-[#eceff9] bg-white shadow-[0_3px_14px_-8px_rgba(17,21,44,0.08)]">
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 pb-2 pt-3">
            <div className="flex items-center gap-2.5">
              <h2 className="text-[14.5px] font-bold text-[#11152c]">
                Monitors Overview
              </h2>
              <RefreshIndicator active={fetching && !query.isLoading} />
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={fetching}
                onClick={() => {
                  void query.refetch();
                  results.forEach((q) => void q.refetch());
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-[#e4e7f4] bg-[#f8f8fc] px-2 py-0.5 text-[11.5px] font-medium text-[#505575] transition hover:text-[#7545ef] disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3 w-3 ${fetching ? 'animate-spin' : ''}`}
                />
                Refresh
              </button>
              <Link
                to={ROUTES.MONITORS}
                className="text-[12px] font-semibold text-[#5424ea] no-underline hover:text-[#7545ef] hover:no-underline"
              >
                View All
              </Link>
            </div>
          </div>

          {sortedRows.length === 0 ? (
            <div className="flex items-center justify-between gap-4 border-t border-[#edf0f8] px-5 py-4">
              <div>
                <p className="text-[13px] font-semibold text-[#11152c]">
                  {hasError ? 'Unable to load monitors' : 'No monitors yet'}
                </p>
                <p className="text-[12px] text-[#505575]">
                  {hasError
                    ? 'Please retry once the backend is reachable.'
                    : 'Create your first monitor to track uptime and latency.'}
                </p>
              </div>
              {!hasError && (
                <Link
                  to={ROUTES.NEW_MONITOR}
                  className="inline-flex h-[34px] shrink-0 items-center gap-1.5 rounded-xl bg-[linear-gradient(135deg,#8b5cf6_0%,#7545ef_50%,#5424ea_100%)] px-4 text-[12.5px] font-semibold text-white no-underline hover:brightness-105 hover:no-underline"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create Monitor
                </Link>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-[12.5px]">
                <thead>
                  <tr className="border-y border-[#edf0f8] text-[11px] font-semibold text-[#505575]">
                    <th className="px-5 py-2">API / Monitor</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Uptime</th>
                    <th className="px-3 py-2">Avg. Response</th>
                    <th className="px-3 py-2">Last Check</th>
                    <th className="w-9 px-2 py-2">
                      <span className="sr-only">Open</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f0f2fa]">
                  {sortedRows.slice(0, 3).map((m) => (
                    <tr key={m.id} className="transition hover:bg-[#f8f8fd]">
                      <td className="px-5 py-2">
                        <Link
                          to={`/monitors/${m.id}`}
                          className="flex items-center gap-2.5 no-underline hover:no-underline"
                        >
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#ede9fe] text-[#7545ef]">
                            <Box className="h-4 w-4" />
                          </span>
                          <span className="min-w-0 leading-tight">
                            <span className="block font-semibold text-[#11152c]">
                              {m.name}
                            </span>
                            <span className="block max-w-[180px] truncate text-[10.5px] text-[#505575]">
                              {getUrlPath(m.url)}
                            </span>
                          </span>
                        </Link>
                      </td>
                      <td className="px-3 py-2">
                        <StatusPill status={m.status} />
                      </td>
                      <td className="px-3 py-2 font-medium text-[#505575]">
                        {byId.get(m.id)?.uptime}
                      </td>
                      <td className="px-3 py-2 font-medium text-[#505575]">
                        {byId.get(m.id)?.latency}
                      </td>
                      <td className="px-3 py-2 text-[#505575]">{m.checked}</td>
                      <td className="px-2 py-2 text-right">
                        <Link
                          to={`/monitors/${m.id}`}
                          aria-label={`View ${m.name}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#666c8e] hover:bg-[#eef0fa] hover:text-[#11152c]"
                        >
                          <MoreVertical className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-[#eceff9] bg-white px-4 py-3 shadow-[0_3px_14px_-8px_rgba(17,21,44,0.08)]">
          <h2 className="text-[14.5px] font-bold text-[#11152c]">
            Quick Actions
          </h2>
          <div className="mt-2.5 space-y-2">
            <Link
              to={ROUTES.NEW_MONITOR}
              className="group flex items-center justify-between rounded-xl border border-[#eaedf7] bg-[#fcfcff] px-3.5 py-2.5 no-underline transition hover:border-[#d3c8fa] hover:bg-white hover:no-underline"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#efeaff] text-[#7545ef]">
                  <Plus className="h-4 w-4" />
                </span>
                <div className="leading-tight">
                  <div className="text-[13px] font-bold text-[#11152c]">
                    Add Monitor
                  </div>
                  <div className="text-[11px] text-[#505575]">
                    Create a new API monitor
                  </div>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-[#666c8e] transition group-hover:translate-x-0.5 group-hover:text-[#7545ef]" />
            </Link>

            <button
              type="button"
              disabled
              title="OpenAPI import is not yet supported by the backend."
              className="flex w-full cursor-not-allowed items-center justify-between rounded-xl border border-[#eaedf7] bg-[#fcfcff] px-3.5 py-2.5 text-left opacity-75"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#efeaff] text-[#7545ef]">
                  <CloudUpload className="h-4 w-4" />
                </span>
                <div className="leading-tight">
                  <div className="text-[13px] font-bold text-[#11152c]">
                    Import from OpenAPI
                  </div>
                  <div className="text-[11px] text-[#505575]">
                    Upload Swagger / OpenAPI spec (coming soon)
                  </div>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-[#94a3b8]" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
