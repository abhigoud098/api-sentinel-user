import type { Check } from '@/api/contracts';
import { timestamp } from '@/hooks/useMonitors';
export default function Chart({ checks }: { checks: Check[] }) {
  const data = checks.slice().reverse();
  const max = Math.max(3, ...data.map((c) => c.responseTimeMs ?? 0));
  const step = Math.ceil(max / 3);
  if (!data.some((c) => c.responseTimeMs != null)) return null;
  return (
    <section className="panel pad graph">
      <h2>Response time</h2>
      <p>
        Latest {data.length} checks in milliseconds. Red points are failures.
      </p>
      <div className="plot">
        {[3, 2, 1, 0].map((n) => (
          <div key={n} style={{ top: ((3 - n) * 100) / 3 + '%' }}>
            <span>{(n * step).toLocaleString()}</span>
          </div>
        ))}
        <svg
          viewBox="0 0 1000 220"
          preserveAspectRatio="none"
          role="img"
          aria-label="Recent response times"
        >
          <path
            d={data
              .map((c, i) =>
                c.responseTimeMs == null
                  ? ''
                  : (data[i - 1]?.responseTimeMs == null ? 'M' : 'L') +
                    (i * 1000) / Math.max(1, data.length - 1) +
                    ' ' +
                    (220 - (c.responseTimeMs * 220) / (3 * step))
              )
              .join(' ')}
            vectorEffect="non-scaling-stroke"
            stroke="var(--blue)"
            strokeWidth="1.8"
            fill="none"
          />
        </svg>
        {data.map(
          (c, i) =>
            c.responseTimeMs != null && (
              <i
                key={c.id}
                title={
                  timestamp(c.checkedAt) + ' · ' + c.responseTimeMs + ' ms'
                }
                style={{
                  background: c.success ? 'var(--blue)' : 'var(--red)',
                  left: (i * 100) / Math.max(1, data.length - 1) + '%',
                  top: 100 - (c.responseTimeMs * 100) / (3 * step) + '%',
                }}
              />
            )
        )}
        <footer className="between">
          {timestamp(data[0].checkedAt)}{' '}
          <time>{timestamp(data[data.length - 1].checkedAt)}</time>
        </footer>
      </div>
    </section>
  );
}
