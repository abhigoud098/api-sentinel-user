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
import { AxiosError, AxiosHeaders } from 'axios';
import Agents from './index';
import client from '@/lib/axios';
import type { Incident, IncidentAnalysis } from '@/api/contracts';

vi.mock('@/lib/axios', () => ({ default: { request: vi.fn() } }));
const request = vi.mocked(client.request);

const baseDate = Date.parse('2027-01-01T12:00:00Z');

function makeIncident(id: number, overrides: Partial<Incident> = {}): Incident {
  const iso = new Date(baseDate - (20 - id) * 60_000).toISOString();
  return {
    id,
    monitorId: 1,
    status: 'OPEN',
    startedAt: iso,
    createdAt: iso,
    updatedAt: iso,
    resolvedAt: null,
    resolvedByCheckId: null,
    durationSeconds: null,
    failureCount: 3,
    lastErrorType: 'TIMEOUT',
    ...overrides,
  };
}

const sampleMonitor = {
  id: 1,
  name: 'Payment API',
  url: 'https://api.example.com/api/v1/payments',
  isActive: true,
  status: 'DOWN',
  intervalSeconds: 60,
  timeoutMs: 5000,
  expectedStatusMin: 200,
  expectedStatusMax: 299,
  failureThreshold: 3,
  consecutiveFailures: 3,
  createdAt: '2027-01-01T10:00:00Z',
};

function makeAnalysis(
  status: IncidentAnalysis['status'],
  overrides: Partial<IncidentAnalysis> = {}
): IncidentAnalysis {
  return {
    id: 100,
    status,
    summary:
      status === 'COMPLETED'
        ? 'The endpoint timed out on three consecutive checks.'
        : null,
    severity: status === 'COMPLETED' ? 'HIGH' : null,
    possibleCauses:
      status === 'COMPLETED'
        ? ['Database unavailable', 'Service overloaded']
        : null,
    investigationSteps:
      status === 'COMPLETED'
        ? ['Check application logs', 'Check dependency health']
        : null,
    errorMessage: status === 'FAILED' ? 'Provider timed out.' : null,
    createdAt: '2027-01-01T12:05:00Z',
    updatedAt: '2027-01-01T12:06:00Z',
    ...overrides,
  };
}

function renderAgents(path = '/agents') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/agents" element={<Agents />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

it('shows loading skeleton while incidents are fetching', () => {
  request.mockReturnValue(new Promise(() => {}));
  renderAgents();
  expect(screen.getByLabelText('Loading AI Agent')).toBeInTheDocument();
});

it('shows error state with retry when loading incidents fails', async () => {
  let attempts = 0;
  request.mockImplementation(async ({ url }) => {
    if (url?.startsWith('/monitors?')) return { data: [sampleMonitor] };
    if (url?.startsWith('/incidents?')) {
      attempts++;
      if (attempts === 1) throw new Error('Server offline');
      return { data: [] };
    }
    return { data: null };
  });

  renderAgents();
  await screen.findByText('Couldn’t load incidents');
  expect(screen.getByText('Server offline')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  await screen.findByText('No incidents to analyze');
});

it('shows empty state without coming-soon text or chat box when there are no incidents', async () => {
  request.mockImplementation(async ({ url }) => {
    if (url?.startsWith('/monitors?')) return { data: [sampleMonitor] };
    return { data: [] };
  });

  renderAgents();
  await screen.findByText('No incidents to analyze');
  expect(screen.queryByText(/coming soon/i)).toBeNull();
  expect(screen.queryByRole('textbox')).toBeNull();
});

it('paginates 8 per page newest first, fetches details only for visible 8, and displays all analysis statuses', async () => {
  const incidents = Array.from({ length: 9 }, (_, i) =>
    makeIncident(i + 1, {
      lastErrorType: i === 5 ? 'DNS_ERROR' : 'TIMEOUT',
    })
  );

  request.mockImplementation(async ({ url }) => {
    if (url?.startsWith('/monitors?')) return { data: [sampleMonitor] };
    if (url?.startsWith('/incidents?')) return { data: incidents };
    if (url === '/incidents/9') {
      return {
        data: { ...incidents[8], latestAnalysis: makeAnalysis('COMPLETED') },
      };
    }
    if (url === '/incidents/8') {
      return {
        data: { ...incidents[7], latestAnalysis: makeAnalysis('PENDING') },
      };
    }
    if (url === '/incidents/7') {
      return {
        data: { ...incidents[6], latestAnalysis: makeAnalysis('FAILED') },
      };
    }
    const id = Number(url?.split('/').pop());
    const found = incidents.find((i) => i.id === id) ?? incidents[0];
    return { data: { ...found, latestAnalysis: null } };
  });

  renderAgents();
  await screen.findByText('Analyzed');

  // Only the 8 visible incidents (INC-9 down to INC-2) fetched details
  const detailCalls = request.mock.calls.filter(([c]) =>
    /^\/incidents\/\d+$/.test(c.url ?? '')
  );
  expect(detailCalls).toHaveLength(8);
  expect(
    detailCalls.some(([c]) => c.url === '/incidents/1')
  ).toBe(false);

  // All 4 statuses visible
  expect(screen.getByText('Analyzed')).toBeInTheDocument();
  expect(screen.getByText('Analyzing')).toBeInTheDocument();
  expect(screen.getByText('Failed')).toBeInTheDocument();
  expect(screen.getAllByText('Not analyzed').length).toBeGreaterThanOrEqual(1);

  // Right panel displays completed analysis + disclaimer
  expect(screen.getByText('High severity')).toBeInTheDocument();
  expect(
    screen.getByText('The endpoint timed out on three consecutive checks.')
  ).toBeInTheDocument();
  expect(screen.getByText('Database unavailable')).toBeInTheDocument();
  expect(screen.getByText('Check application logs')).toBeInTheDocument();
  expect(
    screen.getByText(
      'AI suggestions can be wrong. Verify them before making changes.'
    )
  ).toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'Analyze again' })
  ).toBeEnabled();

  // Navigate to page 2 -> fetches INC-1
  fireEvent.click(screen.getByLabelText('Next page'));
  await screen.findByRole('heading', { name: 'INC-1 · Payment API' });
  expect(
    request.mock.calls.some(([c]) => c.url === '/incidents/1')
  ).toBe(true);
});

it('posts analyze, polls while pending, and stops once completed', async () => {
  let state: 'NONE' | 'PENDING' | 'COMPLETED' = 'NONE';
  const inc = makeIncident(1);

  request.mockImplementation(async ({ url, method }) => {
    if (url?.startsWith('/monitors?')) return { data: [sampleMonitor] };
    if (url?.startsWith('/incidents?')) return { data: [inc] };
    if (method === 'POST' && url === '/incidents/1/analyze') {
      state = 'PENDING';
      return { data: { id: 7, incidentId: 1, status: 'PENDING' } };
    }
    return {
      data: {
        ...inc,
        latestAnalysis: state === 'NONE' ? null : makeAnalysis(state),
      },
    };
  });

  renderAgents();
  await screen.findByText('Not analyzed yet');

  fireEvent.click(screen.getByRole('button', { name: 'Analyze' }));
  await screen.findByText(/Analysis in progress/);

  expect(request).toHaveBeenCalledWith(
    expect.objectContaining({
      method: 'POST',
      url: '/incidents/1/analyze',
    })
  );

  state = 'COMPLETED';
  await screen.findByText(
    'The endpoint timed out on three consecutive checks.',
    {},
    { timeout: 8500 }
  );
  expect(request.mock.calls.filter(([c]) => c.method === 'POST')).toHaveLength(
    1
  );
}, 15000);

it.each([
  [409, 'already in progress'],
  [429, 'Too many requests'],
  [503, 'unavailable'],
] as const)('shows clear message on %i from analyze', async (status, text) => {
  const inc = makeIncident(1);
  request.mockImplementation(async ({ url, method }) => {
    if (url?.startsWith('/monitors?')) return { data: [sampleMonitor] };
    if (url?.startsWith('/incidents?')) return { data: [inc] };
    if (method === 'POST' && url === '/incidents/1/analyze') {
      throw new AxiosError(
        'Request failed',
        'ERR_BAD_REQUEST',
        undefined,
        undefined,
        {
          status,
          statusText: 'Error',
          data: { message: 'Error' },
          headers: new AxiosHeaders(
            status === 429 ? { 'retry-after': '30' } : {}
          ),
          config: { headers: new AxiosHeaders() },
        }
      );
    }
    return { data: { ...inc, latestAnalysis: null } };
  });

  renderAgents();
  await screen.findByText('Not analyzed yet');

  fireEvent.click(screen.getByRole('button', { name: 'Analyze' }));
  await waitFor(() => {
    expect(screen.getByRole('alert')).toHaveTextContent(text);
  });
  if (status === 429) {
    expect(screen.getByRole('button', { name: /Wait \d+s/ })).toBeDisabled();
  }
});
