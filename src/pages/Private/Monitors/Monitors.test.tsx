import { it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { api } from '@/api/sentinel';
import client from '@/lib/axios';
import Monitors from './index';

vi.mock('@/lib/axios', () => ({ default: { request: vi.fn() } }));
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});
it('uses the monitor API verbs, query parameters and partial edit body', async () => {
  const request = vi.mocked(client.request);
  request.mockResolvedValue({ data: undefined });
  const input = { name: 'Example', url: 'https://example.com' };
  await api.createMonitor(input);
  await api.monitors();
  await api.monitor(8);
  await api.analytics(8, '30d');
  await api.editMonitor(8, { method: 'HEAD' });
  await api.pause(8);
  await api.resume(8);
  await expect(api.deleteMonitor(8)).resolves.toBeUndefined();
  expect(
    request.mock.calls.map(([{ method, url, data }]) => [method, url, data])
  ).toEqual([
    ['POST', '/monitors', input],
    ['GET', '/monitors?page=1&limit=20', undefined],
    ['GET', '/monitors/8', undefined],
    ['GET', '/monitors/8/analytics?range=30d', undefined],
    ['PATCH', '/monitors/8', { method: 'HEAD' }],
    ['POST', '/monitors/8/pause', undefined],
    ['POST', '/monitors/8/resume', undefined],
    ['DELETE', '/monitors/8', undefined],
  ]);
});
it('loads analytics, confirms pause, resumes and deletes a monitor', async () => {
  let active = true;
  let deleted = false;
  vi.mocked(client.request).mockImplementation(async ({ url }) => {
    if (url?.endsWith('/pause')) active = false;
    if (url?.endsWith('/resume')) active = true;
    const item = {
      id: 8,
      name: 'Example',
      url: 'https://example.com',
      method: 'HEAD',
      status: 'UP',
      isActive: active,
      intervalSeconds: 60,
    };
    if (url?.includes('analytics'))
      return {
        data: {
          buckets: [],
          totalChecks: 4,
          successfulChecks: 3,
          failedChecks: 1,
          uptimePercent: 75,
          averageLatencyMs: 52,
        },
      };
    if (url?.includes('?')) return { data: deleted ? [] : [item] };
    if (url === '/monitors/8') {
      deleted = true;
      return { data: undefined };
    }
    return { data: item };
  });
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <MemoryRouter>
        <Monitors />
      </MemoryRouter>
    </QueryClientProvider>
  );
  expect(await screen.findByText('75.00%')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('switch', { name: 'Pause Example' }));
  expect(active).toBe(true);
  fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
  fireEvent.click(
    await screen.findByRole('switch', { name: 'Resume Example' })
  );
  await screen.findByRole('switch', { name: 'Pause Example' });
  fireEvent.click(screen.getByLabelText('Actions for Example'));
  fireEvent.click(screen.getByText('Delete'));
  fireEvent.click(screen.getAllByText('Delete').at(-1)!);
  expect(await screen.findByText('No monitors yet')).toBeInTheDocument();
});
