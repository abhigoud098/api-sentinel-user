import { type JSX } from 'react';

const TIMELINE = [
  { time: '10:30', event: 'First failed check (503)' },
  { time: '10:32', event: 'Threshold reached, incident opened' },
  { time: '10:32', event: 'Email alert sent' },
];

export default function IncidentDetail(): JSX.Element {
  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-[#0f172a]">
          Payments API is down
        </h1>
        <button
          type="button"
          className="rounded-lg bg-[#1d5bbf] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#184da3]"
        >
          Analyze with AI
        </button>
      </div>

      {/* KPI Cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#e5e7eb] bg-white px-5 py-4">
          <p className="text-xs font-medium text-[#64748b]">Incident</p>
          <p className="mt-1 text-2xl font-bold text-[#b91c1c]">Open</p>
        </div>
        <div className="rounded-xl border border-[#e5e7eb] bg-white px-5 py-4">
          <p className="text-xs font-medium text-[#64748b]">Started</p>
          <p className="mt-1 text-2xl font-bold text-[#0f172a]">10:30</p>
        </div>
        <div className="rounded-xl border border-[#e5e7eb] bg-white px-5 py-4">
          <p className="text-xs font-medium text-[#64748b]">Failed checks</p>
          <p className="mt-1 text-2xl font-bold text-[#0f172a]">3</p>
        </div>
      </div>

      {/* Timeline */}
      <div className="mb-6 rounded-xl border border-[#e5e7eb] bg-white">
        <div className="border-b border-[#f1f5f9] px-6 py-4">
          <h2 className="text-base font-semibold text-[#0f172a]">Timeline</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#e5e7eb] text-xs font-medium text-[#64748b]">
                <th className="w-32 px-6 py-3">Time</th>
                <th className="px-6 py-3">Event</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1f5f9]">
              {TIMELINE.map((item, i) => (
                <tr key={i} className="hover:bg-[#f8fafc]">
                  <td className="px-6 py-3.5 text-[#334155]">{item.time}</td>
                  <td className="px-6 py-3.5 text-[#1e293b]">{item.event}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* AI Analysis Card */}
      <div className="rounded-xl border border-[#e5e7eb] bg-white p-6">
        <h2 className="mb-4 text-base font-semibold text-[#0f172a]">
          AI analysis: high severity
        </h2>

        <div className="mb-5">
          <h3 className="mb-2 text-sm font-semibold text-[#0f172a]">
            Possible causes
          </h3>
          <ul className="list-inside list-disc space-y-1.5 text-sm text-[#334155]">
            <li>Upstream server unavailable</li>
            <li>Database connection failure</li>
          </ul>
        </div>

        <div className="mb-5">
          <h3 className="mb-2 text-sm font-semibold text-[#0f172a]">
            What to check
          </h3>
          <ul className="list-inside list-disc space-y-1.5 text-sm text-[#334155]">
            <li>Read the server logs from 10:30</li>
            <li>Check database connectivity</li>
            <li>Verify the upstream service health</li>
          </ul>
        </div>

        <p className="text-xs text-[#64748b]">
          AI suggestions can be wrong. Confirm them in your logs.
        </p>
      </div>
    </div>
  );
}
