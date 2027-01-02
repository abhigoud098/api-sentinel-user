import { ApiError } from '@/utils/api-error.utils';
import { it, vi, expect, beforeEach, afterEach } from 'vitest';
import {
  render,
  screen,
  fireEvent,
  waitFor,
  cleanup,
} from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import MonitorForm from './index';
import { api } from '@/api/sentinel';
import { validateEndpoint } from './validateEndpoint';
vi.mock('../Monitors', () => ({ default: () => null }));
vi.mock('@/api/sentinel', () => ({
  api: {
    createMonitor: vi.fn(),
    editMonitor: vi.fn(),
    monitor: vi.fn(),
    checkNow: vi.fn(),
  },
}));
const input = {
  environment: 'Production',
  type: 'REST API',
  tags: [] as string[],
  description: null,
  name: 'Example',
  url: 'https://example.com',
  method: 'GET',
  timeoutMs: 5000,
  intervalSeconds: 300,
  expectedStatusMin: 200,
  expectedStatusMax: 299,
  failureThreshold: 3,
} as const;
const monitor = {
  ...input,
  id: 42,
  userId: 1,
  isActive: true,
  status: 'PENDING',
  consecutiveFailures: 0,
  lastCheckedAt: null,
  lastSuccessAt: null,
  lastFailureAt: null,
  nextCheckAt: '',
  createdAt: '',
  updatedAt: '',
} as const;
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  vi.mocked(api.createMonitor).mockResolvedValue(monitor);
  vi.mocked(api.monitor).mockResolvedValue(monitor);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.resetAllMocks();
  localStorage.clear();
});
function open(edit = false) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter
        initialEntries={[edit ? '/monitors/42/edit' : '/monitors/new']}
      >
        <Routes>
          <Route path="/monitors/new" element={<MonitorForm />} />
          <Route path="/monitors/:id/edit" element={<MonitorForm />} />
          <Route path="/monitors" element={<p>Closed</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}
function fill(url: string = input.url) {
  fireEvent.change(screen.getByLabelText(/Monitor Name/), {
    target: { value: input.name },
  });
  fireEvent.change(screen.getByLabelText(/API Endpoint/), {
    target: { value: url },
  });
}
function create() {
  fireEvent.click(screen.getByRole('button', { name: 'Create Monitor' }));
}
it.each([true, false])(
  'creates with defaults and shows first check (success %s)',
  async (success) => {
    open();
    expect(screen.getByRole('button', { name: 'Advanced' })).toHaveAttribute(
      'aria-expanded',
      'false'
    );
    expect(screen.queryByRole('combobox')).toBeNull();
    vi.mocked(api.checkNow).mockResolvedValue({
      monitor,
      check: {
        id: 1,
        monitorId: 42,
        checkedAt: '',
        success,
        statusCode: success ? 200 : 503,
        responseTimeMs: 87,
        errorMessage: null,
        errorType: null,
      },
    });
    fill();
    create();
    await screen.findByText(
      success ? 'First check passed' : 'First check failed'
    );
    expect(api.createMonitor).toHaveBeenCalledWith(input);
    expect(api.checkNow).toHaveBeenCalledWith(42);
    expect(screen.getByText(/Status code:/)).toHaveTextContent(
      success ? '200' : '503'
    );
    expect(screen.getByText(/Status code:/)).toHaveTextContent('87 ms');
    expect(screen.getByText('Monitor saved')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Done'));
    expect(await screen.findByText('Closed')).toBeInTheDocument();
  }
);
it('keeps the save confirmation when the check request rejects', async () => {
  vi.mocked(api.checkNow).mockRejectedValue(new Error('Timed out'));
  open();
  fill();
  create();
  await screen.findByText(/First check failed. Timed out/);
  expect(screen.getByText('Monitor saved')).toBeInTheDocument();
  expect(screen.queryByText('Create Monitor')).toBeNull();
});
it('blocks private endpoints and asks before discarding changes', async () => {
  const confirm = vi
    .spyOn(window, 'confirm')
    .mockReturnValueOnce(false)
    .mockReturnValueOnce(true);
  open();
  fill('http://localhost:9001');
  create();
  await screen.findByText(/Use a public URL/);
  expect(api.createMonitor).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('Cancel'));
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  fireEvent.click(screen.getByLabelText('Close'));
  expect(confirm).toHaveBeenCalledTimes(2);
  await screen.findByText('Closed');
});
it('edits advanced fields without running a check', async () => {
  vi.mocked(api.editMonitor).mockResolvedValue({ ...monitor, method: 'HEAD' });
  open(true);
  fireEvent.click(await screen.findByText('Advanced'));
  fireEvent.change(screen.getByLabelText('HTTP Method'), {
    target: { value: 'HEAD' },
  });
  fireEvent.click(screen.getByText('Save Changes'));
  await waitFor(() =>
    expect(api.editMonitor).toHaveBeenCalledWith(42, { method: 'HEAD' })
  );
  await screen.findByText('Closed');
  expect(api.checkNow).not.toHaveBeenCalled();
});
it('does not check when creation fails', async () => {
  vi.mocked(api.createMonitor).mockRejectedValue(new Error('Limit reached'));
  open();
  fill();
  create();
  await screen.findByText('Limit reached');
  expect(api.checkNow).not.toHaveBeenCalled();
});
it.each([
  'localhost.',
  'foo.localhost',
  '127.1',
  '10.0.1.2',
  '192.168.3.4',
  '172.31.2.1',
  '169.254.1.2',
  '[::1]',
  '[fd00::1]',
  '[fe80::1]',
  '[::ffff:192.168.1.1]',
])('blocks %s', (host) => {
  expect(validateEndpoint('http://' + host)).not.toBe(true);
});
it.each(['example.org', '172.32.0.1', '[2606:4700::1111]'])(
  'allows %s',
  (host) => {
    expect(validateEndpoint('https://' + host)).toBe(true);
  }
);

it('sends API details on create and limits tags to ten', async () => {
  vi.mocked(api.checkNow).mockRejectedValue(new Error('Timeout'));
  open();
  fill();
  fireEvent.click(screen.getByText('Advanced'));
  fireEvent.change(screen.getByLabelText(/Environment/), {
    target: { value: 'Testing' },
  });
  fireEvent.change(screen.getByLabelText(/API Type/), {
    target: { value: 'Website' },
  });
  const description = screen.getByLabelText(/Description/);
  expect(description).toHaveAttribute('maxlength', '200');
  fireEvent.change(description, { target: { value: 'Health probe' } });
  const tag = screen.getByLabelText(/Tags/);
  expect(tag).toHaveAttribute('maxlength', '30');
  const tags = Array.from({ length: 10 }, (_, i) => 'tag' + i);
  for (const value of tags) {
    fireEvent.change(tag, { target: { value } });
    fireEvent.keyDown(tag, { key: 'Enter' });
  }
  expect(tag).toBeDisabled();
  create();
  await screen.findByText('Monitor saved');
  expect(api.createMonitor).toHaveBeenCalledWith({
    ...input,
    environment: 'Testing',
    type: 'Website',
    tags,
    description: 'Health probe',
  });
});
it('loads details from the API and clears tags and description on edit', async () => {
  localStorage.setItem(
    'sentinel:monitor:1:42',
    JSON.stringify({
      environment: 'Development',
      type: 'Other',
      tags: ['legacy'],
      description: 'Old',
    })
  );
  vi.mocked(api.monitor).mockResolvedValue({
    ...monitor,
    environment: 'Staging',
    type: 'GraphQL',
    tags: ['orders'],
    description: 'Orders API',
  });
  vi.mocked(api.editMonitor).mockResolvedValue(monitor);
  open(true);
  fireEvent.click(await screen.findByText('Advanced'));
  const environment = screen.getByLabelText(/Environment/);
  const type = screen.getByLabelText(/API Type/);
  const description = screen.getByLabelText(/Description/);
  expect(environment).toHaveValue('Staging');
  expect(type).toHaveValue('GraphQL');
  expect(description).toHaveValue('Orders API');
  fireEvent.change(environment, { target: { value: 'Production' } });
  fireEvent.change(type, { target: { value: 'REST API' } });
  fireEvent.change(description, { target: { value: '' } });
  fireEvent.click(screen.getByRole('button', { name: 'orders' }));
  fireEvent.click(screen.getByText('Save Changes'));
  await screen.findByText('Closed');
  expect(api.editMonitor).toHaveBeenCalledWith(42, {
    environment: 'Production',
    type: 'REST API',
    tags: [],
    description: null,
  });
});
it('shows a private URL rejection from the server beside the URL', async () => {
  const message =
    'Use a public HTTP or HTTPS URL without credentials. Localhost, private and restricted addresses are blocked.';
  vi.mocked(api.createMonitor).mockRejectedValue(
    new ApiError('http', message, { statusCode: 400 })
  );
  open();
  fill();
  create();
  expect(await screen.findByRole('alert')).toHaveTextContent(message);
  expect(
    screen.getByLabelText(/API Endpoint/).closest('label')
  ).toHaveTextContent(message);
  expect(api.checkNow).not.toHaveBeenCalled();
});
