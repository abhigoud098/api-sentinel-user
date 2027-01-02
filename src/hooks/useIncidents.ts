import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/api/sentinel';
import type { Incident } from '@/api/contracts';
import { ApiError } from '@/utils/api-error.utils';

export async function loadIncidents(signal: AbortSignal) {
  const all = new Map<number, Incident>();
  for (let page = 1; ; page++) {
    signal.throwIfAborted();
    const batch = await api.incidents(page, signal);
    for (const item of batch) all.set(item.id, item);
    if (batch.length < 100) return [...all.values()];
  }
}
export function useIncidents(enabled = true) {
  return useQuery({
    queryKey: ['incidents', 'all'],
    queryFn: ({ signal }) => loadIncidents(signal),
    enabled,
    staleTime: 60000,
    refetchInterval: 60000,
    retry: false,
  });
}
export function useIncident(id: number) {
  const client = useQueryClient();
  const queryKey = ['incident', id];
  const valid = Number.isInteger(id) && id > 0 && id <= 2147483647;
  const detail = useQuery({
    queryKey,
    enabled: valid,
    queryFn: ({ signal }) => api.incident(id, signal),
    retry: false,
    staleTime: 15000,
    refetchInterval: (q) =>
      q.state.error
        ? false
        : q.state.data?.latestAnalysis?.status === 'PENDING'
          ? 5000
          : false,
  });
  const refresh = () => client.invalidateQueries({ queryKey });
  const analysis = useMutation({
    mutationFn: () => api.analyzeIncident(id),
    retry: false,
    onSuccess: refresh,
    onError: (e) => {
      if (e instanceof ApiError && e.statusCode === 409) void refresh();
    },
  });
  const pending =
    analysis.isPending || detail.data?.latestAnalysis?.status === 'PENDING';
  return { valid, detail, pending, analysis };
}
export function analysisError(error: Error) {
  if (error instanceof ApiError) {
    if (error.statusCode === 409) return 'Analysis is already in progress.';
    if (error.statusCode === 429)
      return error.retryAfter
        ? 'Too many requests. Try again in ' + error.retryAfter + ' seconds.'
        : 'Too many requests. Please try again later.';
    if (error.statusCode === 503)
      return 'AI analysis is unavailable. Please try again later.';
  }
  return error.message || 'Could not start analysis.';
}
