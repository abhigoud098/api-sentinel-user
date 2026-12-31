function parseApiBaseUrl(value: string | undefined): string {
  const baseUrl = value?.trim();
  if (!baseUrl) {
    throw new Error(
      'VITE_API_URL is required. Set it before starting or building the app.'
    );
  }

  const invalidUrl = 'VITE_API_URL must be an absolute HTTP or HTTPS URL.';
  if (!/^https?:\/\/[^/]/i.test(baseUrl) || /[\s\\]/.test(baseUrl)) {
    throw new Error(invalidUrl);
  }

  let url: URL;
  try {
    url = new URL(baseUrl);
  } catch {
    throw new Error(invalidUrl);
  }

  if (url.username || url.password || /[?#]/.test(baseUrl)) {
    throw new Error(
      'VITE_API_URL cannot include credentials, a query or a fragment.'
    );
  }
  if (/\/(api(?:\/v\d+)?)\/+\1(?:\/|$)/i.test(url.pathname)) {
    throw new Error('VITE_API_URL must include the API path prefix only once.');
  }

  return baseUrl.replace(/\/+$/, '');
}

export const envConfig = {
  apiBaseUrl: parseApiBaseUrl(import.meta.env.VITE_API_URL),
  isDevelopment: import.meta.env.DEV,
  isProduction: import.meta.env.PROD,
  mode: import.meta.env.MODE,
} as const;
