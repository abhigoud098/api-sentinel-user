import { Link } from 'react-router-dom';
import type { Monitor } from '@/constants/monitors.constant';
import { Badge } from '..';
import { latency, useChecks } from '@/hooks/useMonitors';
function Recent({ id, bars = false }: { id: string; bars?: boolean }) {
  const q = useChecks(id);
  if (!q.data?.length) return <span>{q.error ? 'Unavailable' : '–'}</span>;
  if (!bars) return <>{latency(q.data[0])}</>;
  const max = Math.max(1, ...q.data.map((c) => c.responseTimeMs ?? 0));
  return (
    <div className="strip">
      {q.data
        .slice()
        .reverse()
        .map((c) => (
          <i
            key={c.id}
            title={latency(c)}
            style={{
              height: Math.max(12, ((c.responseTimeMs ?? 0) * 100) / max) + '%',
              background: c.success ? 'var(--green)' : 'var(--red)',
            }}
          />
        ))}
    </div>
  );
}
import Controls from '../Controls';
export default function MonitorTable({
  rows,
  overview = false,
}: {
  rows: Monitor[];
  overview?: boolean;
}) {
  return (
    <>
      <section className="panel wideOnly">
        {overview && (
          <div className="between cap">
            <h2>Monitors</h2>
            <Link to="/monitors">View all</Link>
          </div>
        )}
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>{overview ? 'Name' : 'Name and URL'}</th>
                <th>State</th>
                {overview && <th>Recent checks</th>}
                <th>Latest response</th>
                <th>Last checked</th>
                {!overview && (
                  <>
                    <th>Interval</th>
                    <th className="right">Actions</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => (
                <tr key={m.id}>
                  <td>
                    <Link className="monitorName" to={'/monitors/' + m.id}>
                      {m.name}
                      <code>{m.url}</code>
                    </Link>
                  </td>
                  <td>
                    <Badge>{m.status}</Badge>
                  </td>
                  {overview && (
                    <td>
                      <Recent id={m.id} bars />
                    </td>
                  )}
                  <td>
                    <Recent id={m.id} />
                  </td>
                  <td>{m.checked}</td>
                  {!overview && (
                    <>
                      <td>{m.interval} min</td>
                      <td>
                        <Controls m={m} />
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {rows.map((m) => (
        <div key={m.id} className="panel smallOnly mobileRow">
          <Link to={'/monitors/' + m.id}>
            <div className="between">
              <b>{m.name}</b>
              <Badge>{m.status}</Badge>
            </div>
            <Recent id={m.id} bars />
            <small className="between">
              <Recent id={m.id} />
              <span>Checked {m.checked}</span>
            </small>
          </Link>
          {!overview && <Controls m={m} />}
        </div>
      ))}
    </>
  );
}
