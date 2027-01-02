import ActionMenu from '@/components/Base/ActionMenu';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Activity,
  ArrowDown,
  Box,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Search,
  TriangleAlert,
  ChevronDown,
} from 'lucide-react';
import { useIncidents, useIncident, analysisError } from '@/hooks/useIncidents';
import { useMonitors } from '@/hooks/useMonitors';
import {
  duration,
  detected,
  endpoint,
  filterIncidents,
} from '@/utils/incident.utils';
import type { Incident } from '@/api/contracts';
import type { Monitor } from '@/constants/monitors.constant';
import './incidents.css';

function IncidentRow({
  item,
  monitor,
  now,
}: {
  item: Incident;
  monitor?: Monitor;
  now: number;
}) {
  const { detail, pending, analysis } = useIncident(item.id);
  const severity = detail.data?.latestAnalysis?.severity;
  const open = item.status === 'OPEN';
  const path = '/incidents/' + item.id;
  return (
    <tr>
      <td>
        <Link to={path}>INC-{item.id}</Link>
      </td>
      <td>
        <Link className="inc-api" to={path}>
          <span>
            <Box size={17} />
          </span>
          <div>
            <strong>{monitor?.name ?? 'Monitor #' + item.monitorId}</strong>
            <small title={monitor?.url}>{endpoint(monitor?.url)}</small>
          </div>
        </Link>
      </td>
      <td>
        {detail.isError ? (
          <button
            className="text-violet-700"
            title="Could not load severity"
            onClick={() => void detail.refetch()}
          >
            Retry
          </button>
        ) : pending ? (
          'Analyzing...'
        ) : detail.isPending ? (
          'Loading...'
        ) : severity ? (
          <span className={'inc-pill ' + severity}>
            {severity === 'LOW' ? (
              <ChevronDown size={15} />
            ) : (
              <TriangleAlert size={14} />
            )}
            {severity[0] + severity.slice(1).toLowerCase()}
          </span>
        ) : (
          '\u2014'
        )}
      </td>
      <td>
        <span className={'inc-pill ' + item.status}>
          {open ? <Activity size={14} /> : <CircleCheck size={14} />}
          {open ? 'Open' : 'Resolved'}
        </span>
      </td>
      <td>
        <time dateTime={item.startedAt}>{detected(item.startedAt)}</time>
      </td>
      <td>{duration(item, now)}</td>
      <td>
        <ActionMenu label={'Actions for INC-' + item.id}>
          <div>
            <Link to={path}>View details</Link>
            <button
              disabled={pending || detail.isPending}
              onClick={() => {
                analysis.mutate();
              }}
            >
              Analyze
            </button>
          </div>
        </ActionMenu>
        {analysis.error && (
          <small role="alert">{analysisError(analysis.error)}</small>
        )}
      </td>
    </tr>
  );
}
export default function Incidents() {
  const list = useIncidents();
  const monitors = useMonitors();
  const [params, setParams] = useSearchParams();
  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    next.delete('page');
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };
  const rows = list.data ?? [];
  const byId = new Map(monitors.data?.map((m) => [Number(m.id), m]));
  const rangeParams = new URLSearchParams(params);
  rangeParams.delete('status');
  rangeParams.delete('q');
  const now = Date.now();
  const period = filterIncidents(rows, byId, rangeParams, now);
  const filtered = filterIncidents(period, byId, params, now);
  const open = period.filter((i) => i.status === 'OPEN').length;
  const pages = Math.ceil(filtered.length / 8);
  const page = Math.max(
    1,
    Math.min(Number.parseInt(params.get('page') ?? '1', 10) || 1, pages)
  );
  const start = (page - 1) * 8;
  const first = Math.max(1, Math.min(page - 2, pages - 4));
  const stats = [
    ['Open', open, TriangleAlert, 'red', 'Needs immediate attention'],
    ['Total', period.length, Activity, 'orange', 'Incidents in this period'],
    [
      'Resolved',
      period.length - open,
      CircleCheck,
      'green',
      'Resolved incidents',
    ],
    [
      'Healthy',
      monitors.data?.filter((m) => m.status === 'Up').length,
      Activity,
      'purple',
      'Healthy monitors',
    ],
  ] as const;
  if (list.isPending || monitors.isPending)
    return (
      <div className="inc-panel" role="status">
        Loading incidents...
      </div>
    );
  return (
    <div className="incidents">
      {list.isError && (
        <div className="inc-panel" role="alert">
          Could not load incidents.{' '}
          <button onClick={() => void list.refetch()}>Retry</button>
        </div>
      )}
      {monitors.isError && (
        <div className="inc-panel" role="alert">
          Monitor names and health unavailable.{' '}
          <button onClick={() => void monitors.refetch()}>Retry</button>
        </div>
      )}
      {list.data && (
        <>
          <div className="inc-stats">
            {stats.map(([label, value, Icon, color, hint]) => (
              <section className={'inc-panel ' + color} key={label}>
                <span>
                  <Icon size={25} />
                </span>
                <div>
                  {label}
                  <strong>{value ?? '\u2014'}</strong>
                  <small>{hint}</small>
                </div>
              </section>
            ))}
          </div>
          <div className="inc-panel inc-tools">
            <div>
              <Search size={19} />
              <input
                type="search"
                aria-label="Search incidents"
                placeholder="Search incidents, APIs, or error types..."
                value={params.get('q') ?? ''}
                onChange={(e) => update('q', e.target.value)}
              />
            </div>
            <select
              aria-label="Status"
              value={params.get('status') ?? ''}
              onChange={(e) => update('status', e.target.value)}
            >
              <option value="">All Status</option>
              <option value="OPEN">Open</option>
              <option value="RESOLVED">Resolved</option>
            </select>
          </div>
          <section className="inc-panel inc-table">
            <h2>All Incidents ({filtered.length})</h2>
            {!filtered.length ? (
              <p className="py-10 text-center">
                {rows.length
                  ? 'No matching incidents. Try a different search or status.'
                  : 'No incidents yet.'}
              </p>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table>
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>API / Monitor</th>
                        <th>Severity</th>
                        <th>Status</th>
                        <th aria-sort="descending">
                          Detected Time{' '}
                          <ArrowDown className="inline" size={14} />
                        </th>
                        <th>Duration</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.slice(start, start + 8).map((item) => (
                        <IncidentRow
                          key={item.id}
                          item={item}
                          monitor={byId.get(item.monitorId)}
                          now={now}
                        />
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="inc-pages">
                  <span>
                    Showing {start + 1} &ndash;{' '}
                    {Math.min(start + 8, filtered.length)} of {filtered.length}{' '}
                    incidents
                  </span>
                  <button
                    aria-label="Previous page"
                    disabled={page <= 1}
                    onClick={() => update('page', String(page - 1))}
                  >
                    <ChevronLeft size={18} />
                  </button>
                  {Array.from(
                    { length: Math.min(pages, 5) },
                    (_, i) => first + i
                  ).map((n) => (
                    <button
                      key={n}
                      aria-current={n === page ? 'page' : undefined}
                      onClick={() => update('page', String(n))}
                    >
                      {n}
                    </button>
                  ))}
                  <button
                    aria-label="Next page"
                    disabled={page >= pages}
                    onClick={() => update('page', String(page + 1))}
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}
