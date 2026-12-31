import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/api/sentinel';
import { queryKeys } from '@/lib/queryKeys';
import { latency, timestamp, useChecks } from '@/hooks/useMonitors';
import { Badge, Skeleton } from '..';
export default function History({ id }: { id: string }) {
  const [page, set] = useState(1),
    [selected, select] = useState(0);
  const list = useChecks(id, page);
  const detail = useQuery({
    queryKey: queryKeys.check(id, selected),
    queryFn: ({ signal }) => api.check(Number(id), selected, signal),
    enabled: !!selected,
  });
  return (
    <section className="panel history">
      <div className="cap">
        <h2>Check history</h2>
      </div>
      {list.isLoading ? (
        <Skeleton />
      ) : list.error ? (
        <p className="pad">
          {list.error.message}{' '}
          <button onClick={() => list.refetch()}>Retry</button>
        </p>
      ) : !list.data?.length ? (
        <p className="pad">
          {page === 1 ? 'Waiting for the first check' : 'No older checks.'}
        </p>
      ) : (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Checked at</th>
                <th>Result</th>
                <th>Status code</th>
                <th>Response</th>
                <th>Error</th>
              </tr>
            </thead>
            <tbody>
              {list.data.map((c) => (
                <tr key={c.id}>
                  <td>
                    <button onClick={() => select(c.id)}>
                      {timestamp(c.checkedAt)}
                    </button>
                  </td>
                  <td>
                    <Badge>
                      {c.success
                        ? 'Success'
                        : c.errorType === 'TIMEOUT'
                          ? 'Timeout'
                          : 'Failed'}
                    </Badge>
                  </td>
                  <td>{c.statusCode ?? '–'}</td>
                  <td>{latency(c)}</td>
                  <td>{c.errorType ?? '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {selected > 0 && (
        <div className="pad stack">
          <div className="between">
            <h2>Check #{selected}</h2>
            <button onClick={() => select(0)}>Close</button>
          </div>
          {detail.error ? (
            detail.error.message
          ) : detail.data ? (
            <>
              <p>
                {new Date(detail.data.checkedAt).toLocaleString()} ·{' '}
                {detail.data.statusCode ?? 'No response'} ·{' '}
                {latency(detail.data)}
              </p>
              {detail.data.errorMessage}
            </>
          ) : (
            <Skeleton />
          )}
        </div>
      )}
      <small className="between">
        <button
          className="btn tiny"
          disabled={page === 1}
          onClick={() => {
            select(0);
            set(page - 1);
          }}
        >
          Newer
        </button>
        Page {page}
        <button
          className="btn tiny"
          disabled={list.data?.length !== 20}
          onClick={() => {
            select(0);
            set(page + 1);
          }}
        >
          Older
        </button>
      </small>
    </section>
  );
}
