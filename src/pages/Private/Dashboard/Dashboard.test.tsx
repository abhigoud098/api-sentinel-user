import { afterEach, expect, it, vi } from 'vitest';
import {
  cleanup,
  render,
  screen,
  fireEvent,
  within,
} from '@testing-library/react';
import { MemoryRouter, Link } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { MonitorAnalytics } from '@/api/contracts';
import { aggregate } from './metrics';
import Dashboard from './index';
import client from '@/lib/axios';

vi.mock('@/lib/axios', () => ({ default: { request: vi.fn() } }));
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

function analytics(
  totalChecks: number,
  successfulChecks: number,
  averageLatencyMs: number | null
): MonitorAnalytics {
  const metrics = {
    totalChecks,
    successfulChecks,
    failedChecks: totalChecks - successfulChecks,
    averageLatencyMs,
    p95LatencyMs: null,
    uptimePercent: totalChecks ? (100 * successfulChecks) / totalChecks : null,
  };
  return {
    ...metrics,
    range: '24h',
    bucketSize: 'hour',
    buckets: [
      {
        ...metrics,
        start: '2027-01-01T00:00:00Z',
        end: '2027-01-01T01:00:00Z',
      },
    ],
  };
}
it('weights uptime by checks and latency by successful samples, excluding null latency', () => {
  const a = analytics(10, 8, 100),
    b = analytics(2, 2, 600),
    c = analytics(8, 4, null);
  b.buckets[0].start = '2027-01-01T00:00:01Z';
  const result = aggregate([a, b, c]);
  expect(result.uptime).toBe(70);
  expect(result.latency).toBe(200);
  expect(result.points).toEqual([{ start: a.buckets[0].start, value: 70 }]);
});
it('distinguishes empty windows from checks that all failed', () => {
  expect(aggregate([])).toEqual({ latency: null, uptime: null, points: [] });
  const result = aggregate([analytics(0, 0, null)]);
  expect(result.uptime).toBeNull();
  expect(result.latency).toBeNull();
  expect(result.points[0].value).toBeNull();
  expect(aggregate([analytics(3, 0, null)]).uptime).toBe(0);
});
function open() {
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <MemoryRouter>
        <Link to="?range=7d">Week</Link>
        <Dashboard />
      </MemoryRouter>
    </QueryClientProvider>
  );
}
const monitors = [
  { id: 1, name: 'Zulu', status: 'UP' },
  { id: 2, name: 'Alpha', status: 'DOWN' },
].map((m) => ({
  ...m,
  isActive: true,
  url: 'https://example.com',
  intervalSeconds: 60,
}));
it('keeps working monitors and recent incidents visible when analytics partially fail', async () => {
  vi.mocked(client.request).mockImplementation(async ({ url }) => {
    if (url === '/incidents?limit=5')
      return {
        data: [
          {
            id: 7,
            monitorId: 2,
            status: 'RESOLVED',
            startedAt: '2027-01-01T00:00:00Z',
            durationSeconds: 65,
          },
        ],
      };
    if (url === '/monitors/1/analytics?range=24h')
      return { data: analytics(5, 4, 123) };
    if (url === '/monitors/2/analytics?range=24h') throw Error('Failed');
    return { data: monitors };
  });
  open();
  await screen.findByText(/totals are incomplete/);
  expect(screen.getAllByText('80.00%')).toHaveLength(2);
  expect(screen.getAllByText('123 ms')).toHaveLength(2);
  expect(
    within(screen.getByRole('row', { name: /Alpha/ })).getAllByText(
      'Unavailable'
    )
  ).toHaveLength(2);
  expect(screen.getByText('Resolved').closest('li')).toHaveTextContent('Alpha');
  expect(screen.getByText('1m 5s')).toBeInTheDocument();
});
it('leaves chart gaps and reloads analytics when the range changes', async () => {
  const data = analytics(2, 2, 100);
  data.buckets.push(
    { ...analytics(0, 0, null).buckets[0], start: '2027-01-01T01:00:00Z' },
    { ...data.buckets[0], start: '2027-01-01T02:00:00Z' }
  );
  vi.mocked(client.request).mockImplementation(async ({ url }) => {
    if (url?.startsWith('/incidents')) return { data: [] };
    if (url?.includes('analytics'))
      return { data: url.endsWith('7d') ? analytics(0, 0, null) : data };
    return { data: monitors.slice(0, 1) };
  });
  open();
  const chart = await screen.findByRole('img', { name: /API uptime over 24h/ });
  expect(chart.querySelectorAll('circle')).toHaveLength(2);
  expect(chart.querySelectorAll('g line')).toHaveLength(0);
  fireEvent.click(screen.getByText('Week'));
  await screen.findByText('Uptime (7d)');
  expect(
    await within(screen.getByRole('row', { name: /Zulu/ })).findAllByText(
      'No data'
    )
  ).toHaveLength(2);
  expect(client.request).toHaveBeenCalledWith(
    expect.objectContaining({ url: '/monitors/1/analytics?range=7d' })
  );
  expect(screen.queryByText('100 ms')).toBeNull();
});

it('keeps monitor status visible when all analytics and incidents fail', async () => {
  vi.mocked(client.request).mockImplementation(async ({ url }) => {
    if (url?.startsWith('/monitors?')) return { data: monitors };
    throw Error('Unavailable');
  });
  open();
  await screen.findByText(/Totals are unavailable/);
  expect(
    await screen.findByText(/Could not load incidents/)
  ).toBeInTheDocument();
  expect(screen.getByRole('row', { name: /Alpha/ })).toHaveTextContent(/Down/i);
  expect(screen.queryByRole('img', { name: /API uptime over/ })).toBeNull();
});
