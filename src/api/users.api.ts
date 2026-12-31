import type { IUser } from '@/interface';
import { request } from './sentinel';

export async function fetchUsersApi(signal?: AbortSignal): Promise<IUser[]> {
  const res = await request<{ data: IUser[] } | IUser[]>('GET', '/users', {
    params: { skip: 0, take: 10, search: '' },
    signal,
  });
  return Array.isArray(res) ? res : res.data;
}

export async function fetchMeApi(signal?: AbortSignal): Promise<IUser> {
  return request<IUser>('GET', '/users/me', { signal });
}
