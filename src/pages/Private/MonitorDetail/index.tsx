import { AnalyticsPanel } from '@/components/Monitoring/Analytics';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQueryClient, useMutation } from '@tanstack/react-query';
import { api } from '@/api/sentinel';
import { queryKeys } from '@/lib/queryKeys';
import type { Monitor, Check } from '@/api/contracts';
import {
  useMonitor,
  updateMonitor,
  row,
  useChecks,
  latency,
} from '@/hooks/useMonitors';
import { Skeleton, Stats, Missing } from '@/components/Monitoring';
import Controls from '@/components/Monitoring/Controls';
import Chart from '@/components/Monitoring/Chart';
import History from '@/components/Monitoring/History';
import StatusBadge, { type StatusValue } from '@/components/Base/StatusBadge';
import RelativeTime from '@/components/Base/RelativeTime';
import ErrorState from '@/components/Base/ErrorState';
import RefreshIndicator from '@/components/Base/RefreshIndicator';
import { formatLatency } from '@/utils/format.utils';
import { ApiError } from '@/utils/api-error.utils';

function toBadgeStatus(status: string): StatusValue {
  if (status === 'Up') return 'UP';
  if (status === 'Down') return 'DOWN';
  if (status === 'Paused') return 'PAUSED';
  return 'PENDING';
}

export default function MonitorDetail() {
  const { id } = useParams();
  const query = useMonitor(id);

  if (query.isLoading) return <Skeleton />;
  if (query.error) {
    if (query.error instanceof ApiError && query.error.statusCode === 404) {
      return <Missing />;
    }
    return (
      <ErrorState
        title="Couldn’t load monitor"
        error={query.error}
        retrying={query.isFetching}
        onRetry={() => void query.refetch()}
      />
    );
  }
  if (!query.data) return <Missing />;

  return <View key={id} record={query.data} isRefreshing={query.isFetching} />;
}

function View({
  record,
  isRefreshing,
}: {
  record: Monitor;
  isRefreshing: boolean;
}) {
  const m = row(record);
  const checks = useChecks(m.id);
  const client = useQueryClient();
  const [until, setUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const remaining = Math.max(0, Math.ceil((until - now) / 1000));

  useEffect(() => {
    if (remaining > 0) {
      const timer = setTimeout(() => setNow(Date.now()), 500);
      return () => clearTimeout(timer);
    }
  }, [remaining, now]);

  const run = useMutation({
    mutationFn: () => api.checkNow(record.id),
    retry: false,
    onMutate: () => {
      setUntil(Date.now() + 10000);
      setNow(Date.now());
    },
    onSuccess: ({ monitor, check }) => {
      updateMonitor(client, m.id, monitor);
      void client.cancelQueries({ queryKey: queryKeys.checks(m.id) });
      client.setQueryData<Check[]>(queryKeys.checks(m.id, 1), (old = []) =>
        [check, ...old.filter((c) => c.id !== check.id)].slice(0, 20)
      );
    },
    onSettled: () => {
      setNow(Date.now());
      setUntil(Date.now() + 10000);
    },
  });

  const checkList = checks.data ?? [];
  const latestCheck = checkList[0];
  const visibleRunError =
    run.error instanceof ApiError && run.error.type === 'cancelled'
      ? null
      : run.error;

  return (
    <>
      <header className="heading between detailTitle">
        <div>
          <div className="crumb">
            <Link to="/monitors">Monitors</Link> / {m.name}
          </div>
          <h1 className="flex flex-wrap items-center gap-3">
            <span>{m.name}</span>
            <StatusBadge status={toBadgeStatus(m.status)} />
            <RefreshIndicator active={isRefreshing || checks.isFetching} />
          </h1>
          <code>
            {m.method} {m.url}
          </code>
        </div>
        <div className="actions flex-wrap">
          <button
            className="btn primary"
            disabled={!record.isActive || run.isPending || remaining > 0}
            onClick={() => run.mutate()}
          >
            {run.isPending
              ? 'Checking...'
              : remaining > 0
                ? 'Check in ' + remaining + 's'
                : 'Check now'}
          </button>
          <Controls m={m} mode="detail" />
        </div>
      </header>

      {visibleRunError && (
        <div role="alert" className="alert">
          {visibleRunError.message}
        </div>
      )}
      {run.data && (
        <div
          role="status"
          className={'alert ' + (run.data.check.success ? 'success' : '')}
        >
          Manual check{' '}
          {run.data.check.success
            ? 'passed'
            : (run.data.check.errorType ?? 'failed')}{' '}
          · {run.data.check.statusCode ?? 'No response'} ·{' '}
          {latency(run.data.check)}
        </div>
      )}
      {!record.isActive && (
        <div className="alert warning">
          Checks are paused. Resume monitoring to run a check.
        </div>
      )}

      <Stats
        items={[
          [
            'Latest response',
            latestCheck ? formatLatency(latestCheck.responseTimeMs) : 'No data',
          ],
          [
            'Consecutive failures',
            `${record.consecutiveFailures}/${m.threshold}`,
          ],
          ['Recent checks', checkList.length],
          ['Last checked', record.lastCheckedAt ? 'Recorded' : 'No data'],
          [
            'Next check',
            record.isActive && record.nextCheckAt ? 'Scheduled' : 'Paused',
          ],
        ]}
      />

      <AnalyticsPanel id={m.id} />
      <section className="panel pad stack">
        <div className="between">
          <h2>Recent check status</h2>
          <div className="flex items-center gap-3 text-xs text-gray-600 dark:text-gray-400">
            <span className="inline-flex items-center gap-1">
              <span
                className="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-500"
                aria-hidden="true"
              />
              Success
            </span>
            <span className="inline-flex items-center gap-1">
              <span
                className="inline-block h-2.5 w-2.5 rounded-sm bg-red-500"
                aria-hidden="true"
              />
              Failed
            </span>
            <span className="inline-flex items-center gap-1">
              <span
                className="inline-block h-2.5 w-2.5 rounded-sm bg-gray-300 dark:bg-gray-700"
                aria-hidden="true"
              />
              No data
            </span>
          </div>
        </div>
        {checkList.length === 0 ? (
          <p className="text-sm text-gray-600 dark:text-gray-400">No data</p>
        ) : (
          <div
            className="flex h-6 gap-1"
            role="img"
            aria-label="Recent check status history"
          >
            {[...checkList].reverse().map((c) => (
              <div
                key={c.id}
                title={`${new Date(c.checkedAt).toLocaleString()} · ${c.success ? 'Success' : (c.errorType ?? 'Failed')} · ${formatLatency(c.responseTimeMs)}`}
                className={`flex-1 rounded-sm ${
                  c.success ? 'bg-emerald-500' : 'bg-red-500'
                }`}
              />
            ))}
          </div>
        )}
      </section>

      {checkList.length > 0 ? (
        <Chart checks={checkList} />
      ) : (
        <section className="panel pad">
          <h2>Response time</h2>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            No data
          </p>
        </section>
      )}

      <div className="columns align">
        <History id={m.id} />
        <section className="panel pad config">
          <h2>Configuration</h2>
          {[
            ['Environment', record.environment],
            ['API Type', record.type],
            ['Tags', record.tags?.join(', ') || 'None'],
            ['Description', record.description || 'None'],
            ['Method', m.method],
            ['Interval', record.intervalSeconds + ' seconds'],
            ['Timeout', m.timeout + ' ms'],
            ['Success status', m.low + '–' + m.high],
            ['Failure threshold', m.threshold + ' in a row'],
            ['Created', m.created],
          ].map(([k, v]) => (
            <p key={k} className="between">
              {k}
              <span className="min-w-0 text-right break-words">{v}</span>
            </p>
          ))}
          <p className="between">
            Last checked
            <span>
              <RelativeTime value={record.lastCheckedAt} />
            </span>
          </p>
          {record.isActive && record.nextCheckAt && (
            <p className="between">
              Next check
              <span>
                <RelativeTime value={record.nextCheckAt} />
              </span>
            </p>
          )}
        </section>
      </div>
    </>
  );
}
