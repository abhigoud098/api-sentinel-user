import axios from 'axios';

export type ApiErrorType =
  | 'http'
  | 'validation'
  | 'network'
  | 'timeout'
  | 'cancelled'
  | 'unknown';
type FieldErrors = Record<string, string[]>;

export class ApiError extends Error {
  readonly name = 'ApiError';
  readonly type: ApiErrorType;
  readonly statusCode: number | null;
  readonly fieldErrors?: FieldErrors;
  readonly code?: string;
  readonly meta?: unknown;
  readonly retryAfter?: number;

  constructor(
    type: ApiErrorType,
    message: string,
    options: {
      statusCode?: number;
      fieldErrors?: FieldErrors;
      code?: string;
      meta?: unknown;
      retryAfter?: number;
    } = {}
  ) {
    super(message);
    this.type = type;
    this.statusCode = options.statusCode ?? null;
    this.fieldErrors = options.fieldErrors;
    this.code = options.code;
    this.meta = options.meta;
    this.retryAfter = options.retryAfter;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function messages(value: unknown): string[] {
  const items: unknown[] = Array.isArray(value) ? value : [value];
  return items.filter(
    (item): item is string => typeof item === 'string' && !!item.trim()
  );
}

function getFieldErrors(value: unknown): FieldErrors | undefined {
  if (!isRecord(value)) return;
  const fields = Object.entries(value)
    .map(([field, errors]) => [field, messages(errors)] as const)
    .filter(([, errors]) => errors.length);
  return fields.length ? Object.fromEntries(fields) : undefined;
}

export function normalizeApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  const code =
    isRecord(error) && typeof error.code === 'string' ? error.code : undefined;
  if (
    axios.isCancel(error) ||
    code === 'ERR_CANCELED' ||
    (isRecord(error) && error.name === 'AbortError')
  ) {
    return new ApiError('cancelled', 'Request cancelled.', { code });
  }

  if (axios.isAxiosError<unknown>(error)) {
    if (error.response) {
      const { status, data } = error.response;
      const body = isRecord(data) ? data : {};
      const fieldErrors = getFieldErrors(body.fieldErrors ?? body.errors);
      const details = messages(body.message ?? data);
      const validation =
        status === 422 ||
        !!fieldErrors ||
        (status === 400 && Array.isArray(body.message));
      const message =
        details.join('; ') ||
        (fieldErrors && Object.values(fieldErrors).flat().join('; ')) ||
        messages(body.error)[0] ||
        error.message ||
        'Request failed.';
      const headers = error.response.headers;
      const rawRetryAfter =
        isRecord(headers) && typeof headers['retry-after'] === 'string'
          ? Number(headers['retry-after'])
          : undefined;
      const retryAfter =
        rawRetryAfter !== undefined && Number.isFinite(rawRetryAfter) && rawRetryAfter > 0
          ? Math.ceil(rawRetryAfter)
          : undefined;
      return new ApiError(validation ? 'validation' : 'http', message, {
        statusCode: status,
        fieldErrors,
        code: typeof body.code === 'string' ? body.code : code,
        meta: body.meta,
        retryAfter,
      });
    }
    if (code === 'ECONNABORTED' || code === 'ETIMEDOUT') {
      return new ApiError('timeout', 'The request timed out.', { code });
    }
    if (code === 'ERR_NETWORK' || error.request) {
      return new ApiError('network', 'Unable to reach the server.', { code });
    }
  }

  return new ApiError(
    'unknown',
    (error instanceof Error && error.message) || 'Something went wrong',
    { code }
  );
}
