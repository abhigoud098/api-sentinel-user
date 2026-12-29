import { type JSX } from 'react';
import { Link } from 'react-router-dom';

const MOCK_INCIDENTS = [
  {
    id: 'payments-down-1',
    title: 'Payments API is down',
    status: 'Open' as const,
    started: '10:30',
    failedChecks: 3,
    duration: 'Ongoing',
  },
];

export default function Incidents(): JSX.Element {
  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-[#0f172a]">
          Incidents
        </h1>
      </div>

      <div className="rounded-xl border border-[#e5e7eb] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#e5e7eb] text-xs font-medium text-[#64748b]">
                <th className="px-6 py-3">Incident</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Started</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-6 py-3">Failed checks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1f5f9]">
              {MOCK_INCIDENTS.map((inc) => (
                <tr key={inc.id} className="hover:bg-[#f8fafc]">
                  <td className="px-6 py-4 font-medium text-[#1e293b]">
                    <Link
                      to={`/incidents/${inc.id}`}
                      className="hover:text-[#1d5bbf] hover:underline"
                    >
                      {inc.title}
                    </Link>
                  </td>
                  <td className="px-4 py-4 font-semibold text-[#b91c1c]">
                    {inc.status}
                  </td>
                  <td className="px-4 py-4 text-[#334155]">{inc.started}</td>
                  <td className="px-4 py-4 text-[#334155]">{inc.duration}</td>
                  <td className="px-6 py-4 text-[#334155]">
                    {inc.failedChecks}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
