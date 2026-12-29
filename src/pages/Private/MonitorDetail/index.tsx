import { type JSX } from 'react';
import { useParams } from 'react-router-dom';
import { MOCK_MONITORS } from '../Dashboard';

const RESPONSE_SERIES = [180, 220, 150, 270, 195, 240, 410, 210, 250, 620, 820];

const RECENT_CHECKS = [
  { time: '10:32', result: 'Failed', code: '—', response: '5000 ms', error: 'Request timed out' },
  { time: '10:31', result: 'Failed', code: '503', response: '1210 ms', error: 'Expected 200-299' },
  { time: '10:30', result: 'Failed', code: '503', response: '980 ms', error: 'Expected 200-299' },
  { time: '10:29', result: 'Passed', code: '200', response: '188 ms', error: '—' },
];

function ResponseLineChart({ data }: { data: number[] }) {
  const width = 900;
  const height = 220;
  const padX = 16;
  const padY = 24;
  const max = Math.max(...data, 1);
  const stepX = (width - padX * 2) / Math.max(data.length - 1, 1);

  const points = data
    .map((val, i) => {
      const x = padX + i * stepX;
      const y = height - padY - (val / max) * (height - padY * 2);
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-56 w-full"
      preserveAspectRatio="none"
    >
      {/* Subtle horizontal gridlines */}
      {[0.25, 0.5, 0.75].map((ratio) => (
        <line
          key={ratio}
          x1={padX}
          x2={width - padX}
          y1={height * ratio}
          y2={height * ratio}
          stroke="#e5e7eb"
          strokeWidth="1"
        />
      ))}
      <polyline
        fill="none"
        stroke="#1d5bbf"
        strokeWidth="3"
        strokeLinejoin="round"
        strokeLinecap="round"
        points={points}
      />
    </svg>
  );
}

export default function MonitorDetail(): JSX.Element {
  const { id } = useParams<{ id: string }>();
  const monitor =
    MOCK_MONITORS.find((m) => m.id === id) ?? MOCK_MONITORS[0];

  const statusColor =
    monitor.status === 'Up'
      ? 'text-[#15803d]'
      : monitor.status === 'Down'
        ? 'text-[#b91c1c]'
        : 'text-[#a16207]';

  return (
    <div>
      {/* Header */}
      <div className="mb-1 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-[#0f172a]">
          {monitor.name}
        </h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="rounded-lg bg-[#1d5bbf] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#184da3]"
          >
            Check now
          </button>
          <button
            type="button"
            className="rounded-lg border border-[#d1d5db] bg-white px-4 py-2 text-sm font-medium text-[#1d5bbf] hover:bg-[#f8fafc]"
          >
            Pause
          </button>
          <button
            type="button"
            className="rounded-lg border border-[#d1d5db] bg-white px-4 py-2 text-sm font-medium text-[#1d5bbf] hover:bg-[#f8fafc]"
          >
            Edit
          </button>
        </div>
      </div>

      <p className="mb-6 text-sm text-[#64748b]">
        {monitor.method} {monitor.url}, every 60 seconds
      </p>

      {/* KPI Cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#e5e7eb] bg-white px-5 py-4">
          <p className="text-xs font-medium text-[#64748b]">Status</p>
          <p className={`mt-1 text-2xl font-bold ${statusColor}`}>
            {monitor.status}
          </p>
        </div>
        <div className="rounded-xl border border-[#e5e7eb] bg-white px-5 py-4">
          <p className="text-xs font-medium text-[#64748b]">Uptime, 24 hours</p>
          <p className="mt-1 text-2xl font-bold text-[#0f172a]">98.2%</p>
        </div>
        <div className="rounded-xl border border-[#e5e7eb] bg-white px-5 py-4">
          <p className="text-xs font-medium text-[#64748b]">
            Failures in a row
          </p>
          <p className="mt-1 text-2xl font-bold text-[#b91c1c]">3</p>
        </div>
      </div>

      {/* Response time chart */}
      <div className="mb-6 rounded-xl border border-[#e5e7eb] bg-white p-6">
        <h2 className="mb-4 text-base font-semibold text-[#0f172a]">
          Response time, last 24 hours
        </h2>
        <ResponseLineChart data={RESPONSE_SERIES} />
      </div>

      {/* Recent checks table */}
      <div className="rounded-xl border border-[#e5e7eb] bg-white">
        <div className="border-b border-[#f1f5f9] px-6 py-4">
          <h2 className="text-base font-semibold text-[#0f172a]">
            Recent checks
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#e5e7eb] text-xs font-medium text-[#64748b]">
                <th className="px-6 py-3">Time</th>
                <th className="px-4 py-3">Result</th>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Response</th>
                <th className="px-6 py-3">Error</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1f5f9]">
              {RECENT_CHECKS.map((check, i) => (
                <tr key={i} className="hover:bg-[#f8fafc]">
                  <td className="px-6 py-3.5 text-[#334155]">{check.time}</td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`font-semibold ${
                        check.result === 'Passed'
                          ? 'text-[#15803d]'
                          : 'text-[#b91c1c]'
                      }`}
                    >
                      {check.result}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-[#334155]">{check.code}</td>
                  <td className="px-4 py-3.5 text-[#334155]">
                    {check.response}
                  </td>
                  <td className="px-6 py-3.5 text-[#475569]">{check.error}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
