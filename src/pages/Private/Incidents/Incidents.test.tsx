import { it, expect, vi, afterEach } from 'vitest';
import {
  render,
  screen,
  fireEvent,
  waitFor,
  cleanup,
} from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Incidents from './index';
import Detail from '../IncidentDetail';
import client from '@/lib/axios';
import { analysisError, loadIncidents } from '@/hooks/useIncidents';
import { filterIncidents } from '@/utils/incident.utils';
import { ApiError } from '@/utils/api-error.utils';
import type { Incident } from '@/api/contracts';
vi.mock('@/lib/axios', () => ({ default: { request: vi.fn() } }));
const request = vi.mocked(client.request);
const date = '2027-01-01T12:00:00Z';
function incident(id: number): Incident {
  return {
    id,
    monitorId: 1,
    status: 'OPEN',
    startedAt: date,
    createdAt: date,
    updatedAt: date,
    resolvedAt: null,
    resolvedByCheckId: null,
    durationSeconds: null,
    failureCount: 1,
    lastErrorType: 'DNS_ERROR',
  };
}
const monitor = {
  id: 1,
  name: 'Orders',
  url: 'https://example.com/orders',
  isActive: true,
  status: 'UP',
  intervalSeconds: 60,
};
function renderPage(path = '/incidents') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/incidents" element={<Incidents />} />
          <Route path="/incidents/:id" element={<Detail />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.resetAllMocks();
});
it('loads every 100-row page and removes overlapping IDs', async () => {
  request
    .mockResolvedValueOnce({
      data: Array.from({ length: 100 }, (_, i) => incident(i + 1)),
    })
    .mockResolvedValueOnce({ data: [incident(100), incident(101)] });
  expect(await loadIncidents(new AbortController().signal)).toHaveLength(101);
  expect(request.mock.calls.map(([c]) => c.url)).toEqual([
    '/incidents?page=1&limit=100',
    '/incidents?page=2&limit=100',
  ]);
});
it('keeps old open incidents in every range and searches monitor and error fields', () => {
  const rows = [incident(1), { ...incident(2), status: 'RESOLVED' as const }];
  const find = (params: string) =>
    filterIncidents(
      rows,
      new Map([[1, monitor]]),
      new URLSearchParams(params),
      Date.parse(date) + 2 * 86400000
    );
  expect(find('range=24h').map((i) => i.id)).toEqual([1]);
  expect(find('range=7d&status=RESOLVED&q=orders')).toHaveLength(1);
  expect(find('range=30d&q=dns+error')).toHaveLength(2);
  expect(find('q=INC-2')).toHaveLength(1);
  expect(find('q=unknown')).toHaveLength(0);
});
it('fetches severity only for the visible page, joins monitors and filters locally', async () => {
  request.mockImplementation(async ({ url }) => {
    if (url?.startsWith('/monitors?')) return { data: [monitor] };
    if (url?.startsWith('/incidents?'))
      return { data: Array.from({ length: 9 }, (_, i) => incident(i + 1)) };
    return {
      data: { latestAnalysis: { status: 'COMPLETED', severity: 'HIGH' } },
    };
  });
  renderPage();
  await waitFor(() => expect(screen.getAllByText('High')).toHaveLength(8));
  expect(screen.getAllByText('/orders')).toHaveLength(8);
  expect(
    request.mock.calls.filter(([c]) => c.url?.startsWith('/incidents/'))
  ).toHaveLength(8);
  expect(screen.getAllByRole('combobox')).toEqual([
    screen.getByLabelText('Status'),
  ]);
  expect(screen.getByRole('columnheader', { name: 'Severity' })).toBeVisible();
  expect(
    screen.queryByRole('columnheader', { name: 'Assigned To' })
  ).toBeNull();
  expect(screen.getAllByRole('cell')).toHaveLength(8 * 7);
  fireEvent.click(screen.getByLabelText('Next page'));
  await screen.findByText('INC-9');
  fireEvent.click(screen.getByLabelText('Actions for INC-9'));
  expect(screen.getByText('View details')).toHaveAttribute(
    'href',
    '/incidents/9'
  );
  fireEvent.change(screen.getByLabelText('Status'), {
    target: { value: 'RESOLVED' },
  });
  await screen.findByText(/No matching incidents/);
  expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
  fireEvent.change(screen.getByLabelText('Status'), { target: { value: '' } });
  await screen.findByText('INC-1');
});
it('posts analysis once, polls pending and displays the completed result and timeline', async () => {
  let state = 'NONE';
  request.mockImplementation(async ({ url, method }) => {
    if (url?.startsWith('/monitors?')) return { data: [monitor] };
    if (method === 'POST') {
      state = 'PENDING';
      return { data: { id: 7, incidentId: 1, status: state } };
    }
    return {
      data: {
        ...incident(1),
        events: [
          { type: 'OPENED', timestamp: date },
          {
            type: 'CHECK_FAILED',
            checkId: 5,
            timestamp: date,
            statusCode: 502,
          },
        ],
        latestAnalysis:
          state === 'NONE'
            ? null
            : {
                status: state,
                summary: 'Review upstream logs',
                severity: 'MEDIUM',
              },
      },
    };
  });
  renderPage('/incidents/1');
  await screen.findByText('Incident opened');
  expect(screen.getByText('HTTP 502')).toBeInTheDocument();
  fireEvent.click(screen.getByText('Analyze'));
  await screen.findByText(/Analysis in progress/);
  await waitFor(() =>
    expect(
      request.mock.calls.filter(([c]) => c.url === '/incidents/1')
    ).toHaveLength(2)
  );
  expect(request).toHaveBeenCalledWith(
    expect.objectContaining({
      method: 'POST',
      url: '/incidents/1/analyze',
      data: undefined,
    })
  );
  state = 'COMPLETED';
  await screen.findByText('Review upstream logs', {}, { timeout: 8500 });
  expect(request.mock.calls.filter(([c]) => c.method === 'POST')).toHaveLength(
    1
  );
}, 15000);
it.each([
  [409, 'already in progress'],
  [429, 'Too many requests'],
  [503, 'unavailable'],
] as const)('explains analysis error %i', (statusCode, text) => {
  expect(
    analysisError(new ApiError('http', 'Request failed', { statusCode }))
  ).toContain(text);
});
