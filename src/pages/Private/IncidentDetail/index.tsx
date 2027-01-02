import { Link, useParams } from 'react-router-dom';
import { useIncident, analysisError } from '@/hooks/useIncidents';
import { useMonitors } from '@/hooks/useMonitors';
import { duration, detected, endpoint } from '@/utils/incident.utils';
import { ApiError } from '@/utils/api-error.utils';
import '../Incidents/incidents.css';

const events = {
  OPENED: 'Incident opened',
  CHECK_FAILED: 'Check failed',
  RECOVERED: 'Recovered',
};
export default function IncidentDetail() {
  const { id } = useParams();
  const { valid, detail, pending, analysis } = useIncident(
    id && /^\d+$/.test(id) ? Number(id) : 0
  );
  const monitors = useMonitors();
  const item = detail.data;
  const monitor = monitors.data?.find((m) => m.id === String(item?.monitorId));
  const result = item?.latestAnalysis;
  const missing =
    !valid ||
    (detail.error instanceof ApiError && detail.error.statusCode === 404);
  return (
    <div className="incidents">
      <Link to="/incidents" className="text-violet-700">
        &larr; All Incidents
      </Link>
      {missing ? (
        <p role="alert">Incident not found.</p>
      ) : (
        <>
          {detail.isPending && <p role="status">Loading incident...</p>}
          {detail.isError && (
            <p role="alert">
              Could not refresh incident details.{' '}
              <button onClick={() => void detail.refetch()}>Retry</button>
            </p>
          )}
          {item && (
            <>
              <section className="inc-panel">
                <div className="inc-heading">
                  <h1>
                    INC-{item.id} &middot;{' '}
                    {monitor?.name ?? 'Monitor #' + item.monitorId}
                  </h1>
                  <span className={'inc-pill ' + item.status}>
                    {item.status === 'OPEN' ? 'Open' : 'Resolved'}
                  </span>
                  <button
                    className="inc-primary"
                    disabled={pending}
                    onClick={() => analysis.mutate()}
                  >
                    {pending ? 'Analyzing...' : 'Analyze'}
                  </button>
                </div>
                {analysis.error && (
                  <p role="alert">{analysisError(analysis.error)}</p>
                )}
                {monitors.isError && (
                  <p role="alert">
                    Could not load monitor.{' '}
                    <button onClick={() => void monitors.refetch()}>
                      Retry
                    </button>
                  </p>
                )}
                <div className="mt-3 flex flex-wrap gap-5 text-sm text-slate-600">
                  {monitor && (
                    <Link to={'/monitors/' + monitor.id}>
                      {monitor.method} {endpoint(monitor.url)}
                    </Link>
                  )}
                  <span>Detected {detected(item.startedAt)}</span>
                  <span>Duration {duration(item, detail.dataUpdatedAt)}</span>
                  <span>{item.failureCount} failed checks</span>
                </div>
              </section>
              <div className="inc-columns">
                <section className="inc-panel">
                  <h2>Timeline</h2>
                  {item.failureCount > 50 && (
                    <p>Showing the latest 50 failed checks.</p>
                  )}
                  {!item.events.length && <p>No events yet.</p>}
                  <ol>
                    {item.events.map((event) => (
                      <li key={event.type + '-' + event.checkId}>
                        <strong>{events[event.type]}</strong>
                        <time dateTime={event.timestamp}>
                          {new Date(event.timestamp).toLocaleString()}
                        </time>
                        {event.errorType?.replaceAll('_', ' ')}{' '}
                        {event.statusCode != null && (
                          <span>HTTP {event.statusCode}</span>
                        )}
                      </li>
                    ))}
                  </ol>
                </section>
                <section className="inc-panel">
                  <h2>AI Analysis</h2>
                  {pending ? (
                    <p role="status">
                      Analysis in progress. This page updates automatically.
                    </p>
                  ) : !result ? (
                    <p>No analysis yet. Select Analyze to request one.</p>
                  ) : result.status === 'FAILED' ? (
                    <p role="alert">
                      {result.errorMessage ||
                        'Analysis failed. Select Analyze to retry.'}
                    </p>
                  ) : (
                    <>
                      <p>
                        Severity <strong>{result.severity ?? '\u2014'}</strong>
                      </p>
                      <p className="mt-3">{result.summary}</p>
                      {result.possibleCauses?.length ? (
                        <>
                          <h3>Possible causes</h3>
                          <ul>
                            {result.possibleCauses.map((cause, i) => (
                              <li key={i}>{cause}</li>
                            ))}
                          </ul>
                        </>
                      ) : null}
                      {result.investigationSteps?.length ? (
                        <>
                          <h3>Investigation steps</h3>
                          <ol className="list-inside list-decimal">
                            {result.investigationSteps.map((step, i) => (
                              <li key={i}>{step}</li>
                            ))}
                          </ol>
                        </>
                      ) : null}
                    </>
                  )}
                </section>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
