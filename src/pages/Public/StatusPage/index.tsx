import { useQuery } from '@tanstack/react-query';
import { api } from '@/api/sentinel';
import { queryKeys } from '@/lib/queryKeys';
import { Badge, Brand } from '@/components/Monitoring';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { ApiError } from '@/utils/api-error.utils';

export default function StatusPage() {
  const online = useOnlineStatus();
  const health = useQuery({
    queryKey: queryKeys.health,
    queryFn: ({ signal }) => api.health(signal),
    retry: false,
    staleTime: 0,
  });
  const ready = useQuery({
    queryKey: queryKeys.ready,
    queryFn: ({ signal }) => api.ready(signal),
    retry: false,
    staleTime: 0,
  });

  const checks = [
    { key: 'health', title: 'API health', expected: 'ok', query: health },
    { key: 'ready', title: 'Readiness', expected: 'ready', query: ready },
  ];

  const isRefreshing = health.isFetching || ready.isFetching;
  const visibleError = (err: unknown) =>
    err instanceof ApiError && err.type === 'cancelled' ? null : err;

  const isUnreachable =
    online &&
    checks.some(({ query }) => {
      const err = visibleError(query.error);
      return (
        err instanceof ApiError &&
        (err.type === 'network' || err.type === 'timeout')
      );
    });

  const refetchAll = () => {
    void health.refetch();
    void ready.refetch();
  };

  return (
    <div className="statusPage">
      <main className="stack">
        <div className="between">
          <Brand />
          {isRefreshing && (
            <span className="text-xs text-gray-500" role="status">
              Refreshing...
            </span>
          )}
        </div>
        <h1>API Sentinel status</h1>

        {isUnreachable && (
          <div className="panel pad stack" role="alert">
            <p className="font-medium">Server unreachable</p>
            <p className="text-sm">
              Could not connect to the API Sentinel backend. Please verify the
              server is running and try again.
            </p>
            <div>
              <button
                className="btn"
                disabled={isRefreshing}
                onClick={refetchAll}
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {checks.map(({ key, title, expected, query }) => {
          const err = visibleError(query.error);
          const statusLabel = query.isPending
            ? 'Checking'
            : query.isFetching
              ? 'Refreshing'
              : query.data?.status === expected
                ? 'Up'
                : 'Unavailable';

          return (
            <section className="panel pad stack" key={key}>
              <div className="between">
                <h2>{title}</h2>
                <Badge>{statusLabel}</Badge>
              </div>
              {err ? (
                <p role="alert">
                  {err instanceof Error ? err.message : 'Request failed.'}
                </p>
              ) : query.data ? (
                <p>Checked {new Date(query.data.timestamp).toLocaleString()}</p>
              ) : (
                <p className="text-sm text-gray-500">Checking service...</p>
              )}
            </section>
          );
        })}

        <button className="btn" disabled={isRefreshing} onClick={refetchAll}>
          {isRefreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </main>
    </div>
  );
}
