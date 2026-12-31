export type StatusValue = 'UP' | 'DOWN' | 'PENDING' | 'PAUSED';

const STATUS_META: Record<
  StatusValue,
  { icon: string; label: string; className: string }
> = {
  UP: {
    icon: '●',
    label: 'Up',
    className:
      'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200',
  },
  DOWN: {
    icon: '▲',
    label: 'Down',
    className:
      'border-red-300 bg-red-50 text-red-800 dark:border-red-700 dark:bg-red-950/60 dark:text-red-200',
  },
  PENDING: {
    icon: '◷',
    label: 'Pending',
    className:
      'border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-700 dark:bg-sky-950/60 dark:text-sky-200',
  },
  PAUSED: {
    icon: '❚❚',
    label: 'Paused',
    className:
      'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200',
  },
};

export default function StatusBadge({ status }: { status: StatusValue }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.className}`}
    >
      <span aria-hidden="true">{meta.icon}</span>
      <span>{meta.label}</span>
    </span>
  );
}
