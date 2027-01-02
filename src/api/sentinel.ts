import { session } from '@/stores/session';
import client from '@/lib/axios';
import { normalizeApiError } from '@/utils/api-error.utils';
import type {
  User,
  UserEdit,
  Admin,
  AdminEdit,
  Success,
  PasswordChange,
  ImageResult,
  Upload,
  Monitor,
  MonitorInput,
  Incident,
  IncidentDetail,
  MonitorAnalytics,
  AnalyticsRange,
  Check,
  Readiness,
  AlertSettings,
} from './contracts';
export interface RequestOptions {
  data?: object;
  params?: Record<string, unknown>;
  signal?: AbortSignal;
  timeout?: number;
}

export async function request<T>(
  method: string,
  url: string,
  options: RequestOptions = {}
): Promise<T> {
  const owner = session.getState().user;
  try {
    const result = (
      await client.request<T>({
        method,
        url,
        data: options.data,
        params: options.params,
        signal: options.signal,
        timeout:
          options.timeout ??
          (url.endsWith('/check') || url === '/upload' ? 30000 : 10000),
      })
    ).data;
    if (owner && session.getState().user?.id !== owner.id)
      throw new Error('Session changed');
    return result;
  } catch (error) {
    throw normalizeApiError(error);
  }
}

async function call<T>(
  method: string,
  url: string,
  data?: object,
  signal?: AbortSignal
): Promise<T> {
  return request<T>(method, url, { data, signal });
}
export const api = {
  me: (signal?: AbortSignal) =>
    call<User>('GET', '/users/me', undefined, signal),
  editMe: (data: UserEdit) => call<Success>('PATCH', '/users/me', data),
  changePassword: (data: PasswordChange) =>
    call<Success>('POST', '/users/me/change-password', data),
  setImage: (profileImage: string) =>
    call<ImageResult>('POST', '/users/me/profile-image', { profileImage }),
  upload(file: File) {
    const form = new FormData();
    form.append('file', file);
    return call<Upload>('POST', '/upload', form);
  },
  admin: (signal?: AbortSignal) =>
    call<Admin>('GET', '/admin', undefined, signal),
  editAdmin: (data: AdminEdit) => call<Success>('PATCH', '/admin', data),
  adminImage: (profileImage: string) =>
    call<ImageResult>('POST', '/admin/profile-image', { profileImage }),
  adminPassword: (data: PasswordChange) =>
    call<Success>('POST', '/admin/change-password', data),
  confirmAdmin: (password: string) =>
    call<Success>('POST', '/admin/authenticate', { password }),
  users: (skip = 0, take = 10, search = '', signal?: AbortSignal) =>
    call<{ count: number; skip: number; take: number; data: User[] }>(
      'GET',
      '/users?' +
        new URLSearchParams({
          skip: String(skip),
          take: String(take),
          search,
        }),
      undefined,
      signal
    ),
  user: (id: number, signal?: AbortSignal) =>
    call<User>('GET', '/users/' + id, undefined, signal),
  editUser: (id: number, data: UserEdit & { password?: string }) =>
    call<void>('PATCH', '/users/' + id, data),
  setUserStatus: (id: number, status: User['status']) =>
    call<Success>('POST', '/users/' + id + '/' + status),
  incidents: (page: number, signal?: AbortSignal) =>
    call<Incident[]>(
      'GET',
      '/incidents?page=' + page + '&limit=100',
      undefined,
      signal
    ),
  incident: (id: number, signal?: AbortSignal) =>
    call<IncidentDetail>('GET', '/incidents/' + id, undefined, signal),
  analyzeIncident: (id: number) =>
    call<{ id: number; incidentId: number; status: 'PENDING' }>(
      'POST',
      '/incidents/' + id + '/analyze'
    ),
  recentIncidents: (signal?: AbortSignal) =>
    call<Incident[]>('GET', '/incidents?limit=5', undefined, signal),
  monitors: (page = 1, limit = 20, signal?: AbortSignal) =>
    call<Monitor[]>(
      'GET',
      '/monitors?page=' + page + '&limit=' + limit,
      undefined,
      signal
    ),
  monitor: (id: number, signal?: AbortSignal) =>
    call<Monitor>('GET', '/monitors/' + id, undefined, signal),
  analytics: (id: number, range: AnalyticsRange, signal?: AbortSignal) =>
    call<MonitorAnalytics>(
      'GET',
      '/monitors/' + id + '/analytics?range=' + range,
      undefined,
      signal
    ),
  createMonitor: (data: MonitorInput) =>
    call<Monitor>('POST', '/monitors', data),
  editMonitor: (id: number, data: Partial<MonitorInput>) =>
    call<Monitor>('PATCH', '/monitors/' + id, data),
  pause: (id: number) => call<Monitor>('POST', '/monitors/' + id + '/pause'),
  resume: (id: number) => call<Monitor>('POST', '/monitors/' + id + '/resume'),
  deleteMonitor: (id: number) => call<void>('DELETE', '/monitors/' + id),
  checkNow: (id: number) =>
    call<{ monitor: Monitor; check: Check }>(
      'POST',
      '/monitors/' + id + '/check'
    ),
  checks: (id: number, page = 1, limit = 20, signal?: AbortSignal) =>
    call<Check[]>(
      'GET',
      '/monitors/' + id + '/checks?page=' + page + '&limit=' + limit,
      undefined,
      signal
    ),
  check: (id: number, checkId: number, signal?: AbortSignal) =>
    call<Check>(
      'GET',
      '/monitors/' + id + '/checks/' + checkId,
      undefined,
      signal
    ),
  health: (signal?: AbortSignal) =>
    call<{ status: 'ok'; timestamp: string; uptime: number }>(
      'GET',
      '/health',
      undefined,
      signal
    ),
  ready: (signal?: AbortSignal) =>
    call<Readiness>('GET', '/ready', undefined, signal),
  alertSettings: (signal?: AbortSignal) =>
    call<AlertSettings>('GET', '/alert-settings', undefined, signal),
  editAlertSettings: (data: Partial<AlertSettings>) =>
    call<AlertSettings>('PATCH', '/alert-settings', data),
};
