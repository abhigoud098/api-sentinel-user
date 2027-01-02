import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { AnalyticsRange, MonitorAnalytics } from '@/api/contracts';
import { analyticsOptions } from '@/hooks/useMonitors';
import { formatLatency, formatUptime } from '@/utils/format.utils';

export function Trend({ data }: { data?: MonitorAnalytics }) {
  const values = data?.buckets.map((b) => b.averageLatencyMs) ?? [];
  const samples = values.filter((v) => v !== null);
  if (!samples.length)
    return (
      <div className="grid h-full place-items-center text-xs opacity-60">
        {data ? 'No latency samples' : '-'}
      </div>
    );
  const low = Math.min(...samples),
    span = Math.max(...samples) - low;
  const x = (i: number) => 2 + (i * 296) / Math.max(1, values.length - 1);
  const y = (v: number) => (span ? 33 - (26 * (v - low)) / span : 20);
  return (
    <svg
      viewBox="0 0 300 40"
      preserveAspectRatio="none"
      className="h-full w-full text-violet-500"
      role="img"
      aria-label={'Average latency over ' + data?.range}
    >
      {values.map((v, i) => {
        if (v === null) return null;
        const prev = values[i - 1];
        return (
          <g key={i}>
            {prev != null && (
              <>
                <polygon
                  points={[
                    [x(i - 1), 40],
                    [x(i - 1), y(prev)],
                    [x(i), y(v)],
                    [x(i), 40],
                  ].join(' ')}
                  fill="currentColor"
                  opacity=".11"
                />
                <line
                  x1={x(i - 1)}
                  y1={y(prev)}
                  x2={x(i)}
                  y2={y(v)}
                  stroke="currentColor"
                  strokeWidth="1.7"
                  vectorEffect="non-scaling-stroke"
                />
              </>
            )}
            <circle cx={x(i)} cy={y(v)} r="1.5" fill="currentColor">
              <title>
                {new Date(data!.buckets[i].start).toLocaleString()} -{' '}
                {formatLatency(v)}
              </title>
            </circle>
          </g>
        );
      })}
    </svg>
  );
}

export function AnalyticsPanel({ id }: { id: string }) {
  const [range, setRange] = useState<AnalyticsRange>('24h');
  const { data, error, refetch } = useQuery(analyticsOptions(id, range));
  return (
    <section className="panel pad stack">
      <div className="between">
        <h2>Monitor analytics</h2>
        <div className="segments">
          {(['24h', '7d', '30d'] as const).map((r) => (
            <button
              key={r}
              aria-pressed={r === range}
              onClick={() => setRange(r)}
            >
              {r}
            </button>
          ))}
        </div>
      </div>
      {error && (
        <p role="alert">
          {error.message}{' '}
          <button className="btn" onClick={() => void refetch()}>
            Retry
          </button>
        </p>
      )}
      {data ? (
        <>
          <div className="flex flex-wrap gap-5 text-sm">
            {[
              ['Checks', data.totalChecks],
              ['Successful', data.successfulChecks],
              ['Failed', data.failedChecks],
              ['Uptime', formatUptime(data.uptimePercent)],
              ['Avg. latency', formatLatency(data.averageLatencyMs)],
              ['P95 latency', formatLatency(data.p95LatencyMs)],
            ].map(([label, value]) => (
              <div key={label}>
                {label}
                <strong className="block">{value}</strong>
              </div>
            ))}
          </div>
          <p>Average response time by {data.bucketSize}</p>
          <div className="h-24">
            <Trend data={data} />
          </div>
          <div className="between text-xs">
            <span>{range} ago</span>
            <span>Now</span>
          </div>
        </>
      ) : (
        !error && 'Loading analytics...'
      )}
    </section>
  );
}
