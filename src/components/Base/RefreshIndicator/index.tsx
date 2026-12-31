export default function RefreshIndicator({
  active,
  label = 'Refreshing...',
}: {
  active: boolean;
  label?: string;
}) {
  if (!active) return null;

  return (
    <span
      role="status"
      aria-live="polite"
      className="inline-flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-400"
    >
      <span
        className="inline-block h-2 w-2 animate-pulse rounded-full bg-blue-500"
        aria-hidden="true"
      />
      {label}
    </span>
  );
}
