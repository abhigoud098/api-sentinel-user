import { useState, type FormEvent, type JSX } from 'react';
import { Link } from 'react-router-dom';
import { MOCK_MONITORS } from '../Dashboard';

export default function Monitors(): JSX.Element {
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [method, setMethod] = useState<'GET' | 'HEAD'>('GET');
  const [intervalSeconds, setIntervalSeconds] = useState(60);

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    setShowModal(false);
    setName('');
    setUrl('');
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-[#0f172a]">
          Monitors
        </h1>
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="rounded-lg bg-[#1d5bbf] px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#184da3]"
        >
          Add monitor
        </button>
      </div>

      <div className="rounded-xl border border-[#e5e7eb] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#e5e7eb] text-xs font-medium text-[#64748b]">
                <th className="px-6 py-3">Name</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">URL</th>
                <th className="px-4 py-3">Method</th>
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
                    <span
                      className={`font-semibold ${
                        m.status === 'Up'
                          ? 'text-[#15803d]'
                          : m.status === 'Down'
                            ? 'text-[#b91c1c]'
                            : 'text-[#a16207]'
                      }`}
                    >
                      {m.status}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-[#475569]">{m.url}</td>
                  <td className="px-4 py-4 font-mono text-xs text-[#334155]">
                    {m.method}
                  </td>
                  <td className="px-4 py-4 text-[#334155]">{m.response}</td>
                  <td className="px-6 py-4 text-[#334155]">{m.interval}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Monitor Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h2 className="mb-4 text-lg font-semibold text-[#0f172a]">
              Add monitor
            </h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#475569]">
                  Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Payments API"
                  className="w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm focus:border-[#1d5bbf] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#475569]">
                  URL
                </label>
                <input
                  type="url"
                  required
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://api.example.com/health"
                  className="w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm focus:border-[#1d5bbf] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#475569]">
                    Method
                  </label>
                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value as 'GET' | 'HEAD')}
                    className="w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm focus:border-[#1d5bbf] focus:outline-none"
                  >
                    <option value="GET">GET</option>
                    <option value="HEAD">HEAD</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#475569]">
                    Interval (seconds)
                  </label>
                  <input
                    type="number"
                    min={30}
                    value={intervalSeconds}
                    onChange={(e) => setIntervalSeconds(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm focus:border-[#1d5bbf] focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg border border-[#d1d5db] px-4 py-2 text-sm font-medium text-[#334155] hover:bg-[#f8fafc]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#1d5bbf] px-4 py-2 text-sm font-medium text-white hover:bg-[#184da3]"
                >
                  Create monitor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
