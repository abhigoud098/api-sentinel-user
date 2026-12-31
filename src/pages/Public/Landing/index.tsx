import { Link } from 'react-router-dom';
import { Badge, Brand, Strip } from '@/components/Monitoring';
import { MOCK_MONITORS } from '@/constants/monitors.constant';
import { ROUTES } from '@/constants';
export default function Landing() {
  return (
    <main className="landing">
      <header className="between">
        <Brand />
        <div className="actions">
          <Link className="ink" to={ROUTES.LOGIN}>
            Sign in
          </Link>
          <Link className="btn primary" to={ROUTES.SIGNUP}>
            Create account
          </Link>
        </div>
      </header>
      <section className="hero">
        <div>
          <h1>Know your API is down before your users tell you</h1>
          <p>
            API Sentinel checks your endpoints on a schedule, opens an incident
            after repeated failures, and suggests where to look first.
          </p>
          <div className="actions">
            <Link className="btn primary" to={ROUTES.SIGNUP}>
              Start monitoring
            </Link>
            <Link className="btn" to={ROUTES.STATUS}>
              View a status page
            </Link>
          </div>
        </div>
        <div className="panel pad sample">
          <div className="between">
            <h2>Live checks</h2>
            <small>Sample data</small>
          </div>
          {MOCK_MONITORS.slice(0, 4).map((m) => (
            <div className="liveRow" key={m.id}>
              <strong>{m.name}</strong>
              <Strip state={m.status} />
              <Badge>{m.status}</Badge>
            </div>
          ))}
          <div className="alert">
            <b>Payments API is down.</b> 5 checks in a row have failed since
            11:05.
          </div>
        </div>
      </section>
      <section className="features">
        {[
          [
            'Scheduled checks',
            'Each monitor records status code, response time and result, so you can see when trouble began.',
          ],
          [
            'One incident per outage',
            'Set how many failures in a row open an incident. It resolves itself when a check succeeds.',
          ],
          [
            'AI hints, clearly labelled',
            'Get possible causes and read-only next steps. They are hypotheses, shown beside the raw evidence.',
          ],
        ].map(([title, body]) => (
          <div key={title}>
            <h2>{title}</h2>
            <p>{body}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
