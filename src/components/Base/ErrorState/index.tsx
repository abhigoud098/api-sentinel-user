import { ApiError } from '@/utils/api-error.utils';

interface ErrorStateProps {
  title?: string;
  error?: unknown;
  onRetry?: () => void;
  retrying?: boolean;
}

export default function ErrorState({
  title = 'Something went wrong',
  error,
  onRetry,
  retrying = false,
}: ErrorStateProps) {
  if (error instanceof ApiError && error.type === 'cancelled') return null;

  const message =
    error instanceof Error
      ? error.message
      : 'Unable to load data. Please try again.';

  return (
    <div
      role="alert"
      className="rounded-xl border border-red-300 bg-red-50 p-6 text-red-900 dark:border-red-800 dark:bg-red-950/50 dark:text-red-100"
    >
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="mt-1 text-sm">{message}</p>
      {onRetry && (
        <button
          type="button"
          className="btn mt-4"
          disabled={retrying}
          onClick={onRetry}
        >
          {retrying ? 'Retrying...' : 'Try again'}
        </button>
      )}
    </div>
  );
}
