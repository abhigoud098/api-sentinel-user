import { QueryClient } from '@tanstack/react-query';
import { ApiError } from '@/utils/api-error.utils';

function shouldRetry(failureCount: number, error: unknown): boolean {
  if (failureCount >= 2) return false;
  if (error instanceof ApiError) {
    if (error.type === 'cancelled' || error.type === 'validation') return false;
    if (error.statusCode !== null && error.statusCode >= 400 && error.statusCode < 500) {
      return false;
    }
    return (
      error.type === 'network' ||
      error.type === 'timeout' ||
      (error.statusCode !== null && error.statusCode >= 500)
    );
  }
  return false;
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: shouldRetry,
    },
    mutations: {
      retry: false,
    },
  },
});
