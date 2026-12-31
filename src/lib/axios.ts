import axios, { type InternalAxiosRequestConfig } from 'axios';
import { session, clearSession } from '@/stores/session';
import { envConfig } from '@/config/env.config';

const client = axios.create({
  baseURL: envConfig.apiBaseUrl,
  timeout: 10000,
  adapter: 'fetch',
  withCredentials: false,
  fetchOptions: { cache: 'no-store' },
});
const origin = new URL(envConfig.apiBaseUrl).origin;
type RequestConfig = InternalAxiosRequestConfig & {
  generation?: number;
  retried?: boolean;
  version?: number;
};
let version = 0;
let pending: Promise<void> | undefined;

client.interceptors.request.use((config: RequestConfig) => {
  const target = new URL(
    client.getUri({ ...config, params: undefined }),
    document.baseURI
  );
  config.withCredentials =
    target.origin === origin && !/\/(health|ready)\/?$/.test(target.pathname);
  if (config.withCredentials) {
    config.headers.set('X-Sentinel-Session', 'cookie');
    config.generation = session.getState().generation;
    config.version = version;
  } else config.headers.delete('X-Sentinel-Session');
  return config;
});
async function renew(generation: number) {
  try {
    await client.post('/auth/refresh');
    if (generation === session.getState().generation) version++;
  } catch (error) {
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 401 &&
      generation === session.getState().generation
    )
      clearSession();
    throw error;
  }
}
export async function finishRefresh() {
  await pending?.catch(() => undefined);
}

client.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (
      !axios.isAxiosError(error) ||
      error.response?.status !== 401 ||
      !error.config
    )
      throw error;
    const config: RequestConfig = error.config;
    const generation = session.getState().generation;
    if (
      !config.withCredentials ||
      config.generation !== generation ||
      config.retried ||
      /\/auth\/(?!session$)/.test(config.url ?? '') ||
      config.url === '/admin/authenticate'
    )
      throw error;
    if (config.version === version) {
      pending ??= renew(generation).finally(() => {
        pending = undefined;
      });
      await pending;
    }
    if (generation !== session.getState().generation) throw error;
    config.retried = true;
    return client.request(config);
  }
);
export default client;
