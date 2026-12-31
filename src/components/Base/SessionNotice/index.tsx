import { useStore } from 'zustand';
import { session } from '@/stores/session';

export default function SessionNotice() {
  const notice = useStore(session, (s) => s.notice);
  if (!notice) return null;

  return (
    <div
      role="alert"
      className="sticky top-0 z-50 flex items-center justify-center gap-3 border-b border-red-300 bg-red-50 px-4 py-2 text-sm text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-100"
    >
      <span>{notice}</span>
      <button
        type="button"
        onClick={() => session.setState({ notice: '' })}
        className="rounded px-2 py-0.5 text-xs font-medium underline"
      >
        Dismiss
      </button>
    </div>
  );
}
