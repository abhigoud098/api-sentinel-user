import { type JSX } from 'react';

export default function Notifications(): JSX.Element {
  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold tracking-tight text-[#0f172a]">
        Notifications
      </h1>
      <div className="rounded-xl border border-[#e5e7eb] bg-white p-6 text-sm text-[#64748b]">
        Alert channels (email, webhook, Slack) will appear here.
      </div>
    </div>
  );
}
