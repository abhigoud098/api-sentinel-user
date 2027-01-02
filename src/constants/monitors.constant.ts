import type { MonitorDetails } from '@/api/contracts';
export type MonitorStatus = 'Up' | 'Down' | 'Paused' | 'Pending';
export interface Monitor extends MonitorDetails {
  id: string;
  name: string;
  url: string;
  method: string;
  interval: number;
  timeout: number;
  low: number;
  high: number;
  threshold: number;
  consecutiveFailures?: number;
  alertsEnabled?: boolean;
  status: MonitorStatus;
  previous?: MonitorStatus;
  response: string;
  lastCheckedAt?: string | null;
  checked: string;
  created: string;
}
export const defaults = {
  method: 'GET',
  interval: 5,
  timeout: 5000,
  low: 200,
  high: 299,
  threshold: 3,
};
export const MOCK_MONITORS: Monitor[] = [
  [
    'payments-api',
    'Payments API',
    'api.acme.dev/payments/health',
    '5,000',
    '11:25',
  ],
  ['auth-service', 'Auth service', 'auth.acme.dev/healthz', '142', '11:27'],
  ['search-api', 'Search API', 'search.acme.dev/status', '231', '11:26'],
  ['webhooks', 'Webhooks relay', 'hooks.acme.dev/ping', '188', '11:28'],
  [
    'staging',
    'Staging gateway',
    'staging.acme.dev/health',
    '196',
    '28 Dec, 18:40',
  ],
].map(([id, name, url, response, checked], i) => ({
  ...defaults,
  environment: 'Production',
  type: 'REST API',
  tags: [],
  description: null,
  id,
  name,
  url: 'https://' + url,
  response: response + ' ms',
  checked,
  created: '2 Dec 2026',
  interval: i === 4 ? 15 : 5,
  status: i === 4 ? 'Paused' : i ? 'Up' : 'Down',
}));
export const incidents = [
  {
    id: 'payments-down-1',
    monitor: 'payments-api',
    day: 31,
    start: '11:05',
    opened: '11:15',
    end: '',
    failed: 5,
    duration: 14,
  },
  {
    id: 'search',
    monitor: 'search-api',
    day: 27,
    start: '14:10',
    opened: '14:20',
    end: '14:30',
    failed: 4,
    duration: 10,
  },
  {
    id: 'auth',
    monitor: 'auth-service',
    day: 19,
    start: '09:30',
    opened: '09:40',
    end: '09:45',
    failed: 3,
    duration: 5,
  },
  {
    id: 'payments-resolved',
    monitor: 'payments-api',
    day: 12,
    start: '21:55',
    opened: '22:05',
    end: '22:15',
    failed: 4,
    duration: 10,
  },
];
export type Incident = (typeof incidents)[number];
