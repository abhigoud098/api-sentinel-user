import { formatRelativeTime } from '@/utils/format.utils';

export default function RelativeTime({ value }: { value?: string | null }) {
  if (!value) return <span>No data</span>;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return <span>No data</span>;

  return (
    <time dateTime={date.toISOString()} title={date.toLocaleString()}>
      {formatRelativeTime(value)}
    </time>
  );
}
