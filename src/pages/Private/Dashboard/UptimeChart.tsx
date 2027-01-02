import { formatUptime } from '@/utils/format.utils';
import type { AnalyticsRange } from '@/api/contracts';

export default function UptimeChart({
  points,
  range,
  message,
}: {
  points: { start: string; value: number | null }[];
  range: AnalyticsRange;
  message: string | null;
}) {
  const values = points.flatMap((p) => (p.value == null ? [] : [p.value]));
  if (message || !values.length)
    return (
      <p className="mt-3 grid flex-1 place-items-center rounded-xl bg-[#faf9ff] text-xs text-[#505575]">
        {message ?? 'No data'}
      </p>
    );
  const floor = Math.min(98, Math.floor(Math.min(...values)));
  const x = (index: number) =>
    points.length === 1 ? 300 : 5 + (590 * index) / (points.length - 1);
  const y = (v: number) => 6 + (148 * (100 - v)) / (100 - floor);
  const date = new Intl.DateTimeFormat(
    undefined,
    range === '24h'
      ? { hour: '2-digit', minute: '2-digit' }
      : { month: 'short', day: 'numeric' }
  );
  const labels = Math.min(points.length, 5);
  return (
    <div className="mt-3 flex min-h-32 flex-1 gap-2 text-[10px] text-[#666c8e]">
      <div className="flex flex-col justify-between pb-5">
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i}>{100 - ((100 - floor) * i) / 4}%</span>
        ))}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <svg
          role="img"
          aria-label={'API uptime over ' + range}
          className="min-h-0 w-full flex-1 rounded-xl bg-gradient-to-b from-violet-50 to-white"
          viewBox="0 0 600 160"
          preserveAspectRatio="none"
        >
          {[6, 43, 80, 117, 154].map((h) => (
            <line
              key={h}
              x1="0"
              x2="600"
              y1={h}
              y2={h}
              stroke="#e6e3fa"
              strokeDasharray="4 4"
            />
          ))}
          {points.map(({ start, value }, i) => {
            if (value === null) return null;
            const prev = points[i - 1]?.value;
            return (
              <g key={start}>
                {prev != null && (
                  <line
                    x1={x(i - 1)}
                    y1={y(prev)}
                    x2={x(i)}
                    y2={y(value)}
                    stroke="#7545ef"
                    strokeWidth="2.5"
                    vectorEffect="non-scaling-stroke"
                  />
                )}
                <circle cx={x(i)} cy={y(value)} r="3" fill="#7545ef">
                  <title>
                    {new Date(start).toLocaleString()} - {formatUptime(value)}
                  </title>
                </circle>
              </g>
            );
          })}
        </svg>
        <div className="mt-1 flex justify-between">
          {Array.from({ length: labels }, (_, i) => {
            const point =
              points[
                Math.round((i * (points.length - 1)) / Math.max(1, labels - 1))
              ];
            return (
              <time key={point.start} dateTime={point.start}>
                {date.format(new Date(point.start))}
              </time>
            );
          })}
        </div>
      </div>
    </div>
  );
}
