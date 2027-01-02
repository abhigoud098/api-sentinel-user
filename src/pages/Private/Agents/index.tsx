import { Bot } from 'lucide-react';

export default function Agents() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[24px] font-extrabold tracking-[-0.03em] text-[#11152c]">
          Agents
        </h1>
        <p className="text-[13.5px] text-[#505575]">
          AI-assisted investigation agents and diagnostics.
        </p>
      </div>

      <section className="flex flex-col items-center justify-center rounded-2xl border border-[#eceff9] bg-white px-6 py-16 text-center shadow-[0_4px_18px_-8px_rgba(17,21,44,0.08)]">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#efeaff] text-[#7545ef]">
          <Bot className="h-6 w-6" />
        </span>
        <h2 className="mt-4 text-[17px] font-bold text-[#11152c]">
          AI Agents coming soon
        </h2>
        <p className="mt-1 max-w-md text-[13.5px] text-[#505575]">
          Automated root-cause hints and diagnostic agents will appear here once
          the backend exposes the AI analysis endpoint.
        </p>
      </section>
    </div>
  );
}
