import { type JSX } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '@/constants';

type MonitorStatus = 'Up' | 'Down' | 'Paused';

interface MockMonitor {
  id: string;
  name: string;
  url: string;
  method: 'GET' | 'HEAD';
  status: MonitorStatus;
  response: string;
  interval: string;
  checks: ('up' | 'down')[];
}

const ALL_UP: ('up' | 'down')[] = Array.from({ length: 30 }, () => 'up');

export const MOCK_MONITORS: MockMonitor[] = [
  {
    id: 'payments-api',
    name: 'Payments API',
    url: 'https://api.example.com/payments/health',
    method: 'GET',
    status: 'Down',
    response: 'Timed out',
    interval: '1 min',
    checks: [...Array.from({ length: 27 }, () => 'up' as const), 'down', 'down', 'down'],
  },
  {
    id: 'auth-service',
    name: 'Auth service',
    url: 'https://api.example.com/auth/health',
    method: 'GET',
    status: 'Up',
    response: '145 ms',
    interval: '1 min',
    checks: ALL_UP,
  },
  {
    id: 'product-catalog',
    name: 'Product catalog',
    url: 'https://api.example.com/catalog',
    method: 'GET',
    status: 'Up',
    response: '279 ms',
    interval: '5 min',
    checks: ALL_UP.map((v, i) => (i === 11 ? 'down' : v)),
  },
  {
    id: 'search-api',
    name: 'Search API',
    url: 'https://api.example.com/search/health',
    method: 'GET',
    status: 'Paused',
    response: '—',
    interval: '5 min',
    checks: ALL_UP,
  },
];

function StatusText({ status }: { status: MonitorStatus }) {
  const color =
    status === 'Up'
      ? 'text-[#15803d]'
      : status === 'Down'
        ? 'text-[#b91c1c]'
        : 'text-[#a16207]';
  return <span className={`font-semibold ${color}`}>{status}</span>;
}

function LastChecksBars({ checks }: { checks: ('up' | 'down')[] }) {
  return (
    <div className="flex items-start gap-[2px]">
      {checks.map((c, idx) => (
        <span
          key={idx}
          className={`inline-block w-[4px] rounded-[1px] ${
            c === 'up'
              ? 'h-5 bg-[#166534]'
              : 'h-3 bg-[#b91c1c]'
          }`}
        />
      ))}
    </div>
  );
}

export default function Dashboard(): JSX.Element {
  const total = MOCK_MONITORS.length;
  const up = MOCK_MONITORS.filter((m) => m.status === 'Up').length;
  const down = MOCK_MONITORS.filter((m) => m.status === 'Down').length;

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-[#0f172a]">
          Overview
        </h1>
        <Link
          to={ROUTES.MONITORS}
          className="rounded-lg bg-[#1d5bbf] px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#184da3]"
        >
          Add monitor
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#e5e7eb] bg-white px-5 py-4">
          <p className="text-xs font-medium text-[#64748b]">Monitors</p>
          <p className="mt-1 text-2xl font-bold text-[#0f172a]">{total}</p>
        </div>
        <div className="rounded-xl border border-[#e5e7eb] bg-white px-5 py-4">
          <p className="text-xs font-medium text-[#64748b]">Up</p>
          <p className="mt-1 text-2xl font-bold text-[#15803d]">{up}</p>
        </div>
        <div className="rounded-xl border border-[#e5e7eb] bg-white px-5 py-4">
          <p className="text-xs font-medium text-[#64748b]">Down</p>
          <p className="mt-1 text-2xl font-bold text-[#b91c1c]">{down}</p>
        </div>
        <div className="rounded-xl border border-[#e5e7eb] bg-white px-5 py-4">
          <p className="text-xs font-medium text-[#64748b]">Average response</p>
          <p className="mt-1 text-2xl font-bold text-[#0f172a]">212 ms</p>
        </div>
      </div>

      {/* Your monitors table */}
      <div className="rounded-xl border border-[#e5e7eb] bg-white">
        <div className="border-b border-[#f1f5f9] px-6 py-4">
          <h2 className="text-base font-semibold text-[#0f172a]">
            Your monitors
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#e5e7eb] text-xs font-medium text-[#64748b]">
                <th className="px-6 py-3">Name</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Last 30 checks</th>
                <th className="px-4 py-3">Response</th>
                <th className="px-6 py-3">Interval</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1f5f9]">
              {MOCK_MONITORS.map((m) => (
                <tr
                  key={m.id}
                  className="transition-colors hover:bg-[#f8fafc]"
                >
                  <td className="px-6 py-4 font-medium text-[#1e293b]">
                    <Link
                      to={`/monitors/${m.id}`}
                      className="hover:text-[#1d5bbf] hover:underline"
                    >
                      {m.name}
                    </Link>
                  </td>
                  <td className="px-4 py-4">
                    <StatusText status={m.status} />
                  </td>
                  <td className="px-4 py-4">
                    <LastChecksBars checks={m.checks} />
                  </td>
                  <td className="px-4 py-4 text-[#334155]">{m.response}</td>
                  <td className="px-6 py-4 text-[#334155]">{m.interval}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
