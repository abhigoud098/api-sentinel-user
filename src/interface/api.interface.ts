import type { ApiError } from '@/utils/api-error.utils';
import type { Method } from 'axios';

export type IApiResponse<T> =
  | { success: true; data: T }
  | { success: false; error: string; details?: ApiError };

export interface IApiRequestOptions<
  TData = unknown,
  TParams = Record<string, unknown>,
> {
  method?: Method;
  endpoint: string;
  timeout?: number;
  signal?: AbortSignal;
  data?: TData;
  params?: TParams;
  headers?: Record<string, string>;
}
