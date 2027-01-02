import { it, expect, vi, afterEach, beforeEach } from 'vitest';
import {
  render,
  screen,
  fireEvent,
  waitFor,
  within,
  cleanup,
} from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthContext } from '@/context/AuthContext';
import Notifications from './index';
import client from '@/lib/axios';
import { useMonitorStore } from '@/stores/useMonitorStore';
import type { AlertSettings, Monitor } from '@/api/contracts';

vi.mock('@/lib/axios', () => ({ default: { request: vi.fn() } }));
const request = vi.mocked(client.request);

const defaultSettings: AlertSettings = {
  emailEnabled: true,
  notifyOnDown: true,
  notifyOnRecovery: true,
};

const sampleMonitors: Monitor[] = [
  {
    id: 1,
    userId: 10,
    name: 'User Service API',
    url: 'https://api.example.com/api/v1/users',
    environment: 'Production',
    type: 'REST API',
    tags: [],
    description: null,
    method: 'GET',
    intervalSeconds: 60,
    timeoutMs: 5000,
    expectedStatusMin: 200,
    expectedStatusMax: 299,
    failureThreshold: 3,
    consecutiveFailures: 0,
    isActive: true,
    alertsEnabled: true,
    status: 'UP',
    lastCheckedAt: '2027-01-01T12:00:00Z',
    lastSuccessAt: '2027-01-01T12:00:00Z',
    lastFailureAt: null,
    nextCheckAt: '2027-01-01T12:01:00Z',
    createdAt: '2027-01-01T10:00:00Z',
    updatedAt: '2027-01-01T12:00:00Z',
  },
  {
    id: 2,
    userId: 10,
    name: 'Payment API',
    url: 'https://api.example.com/api/v1/payments',
    environment: 'Production',
    type: 'REST API',
    tags: [],
    description: null,
    method: 'GET',
    intervalSeconds: 60,
    timeoutMs: 5000,
    expectedStatusMin: 200,
    expectedStatusMax: 299,
    failureThreshold: 3,
    consecutiveFailures: 3,
    isActive: true,
    alertsEnabled: true,
    status: 'DOWN',
    lastCheckedAt: '2027-01-01T12:00:00Z',
    lastSuccessAt: null,
    lastFailureAt: '2027-01-01T12:00:00Z',
    nextCheckAt: '2027-01-01T12:01:00Z',
    createdAt: '2027-01-01T10:00:00Z',
    updatedAt: '2027-01-01T12:00:00Z',
  },
  {
    id: 3,
    userId: 10,
    name: 'Reports API',
    url: 'https://api.example.com/api/v1/reports',
    environment: 'Staging',
    type: 'REST API',
    tags: [],
    description: null,
    method: 'GET',
    intervalSeconds: 300,
    timeoutMs: 5000,
    expectedStatusMin: 200,
    expectedStatusMax: 299,
    failureThreshold: 3,
    consecutiveFailures: 0,
    isActive: false,
    alertsEnabled: true,
    status: 'PENDING',
    lastCheckedAt: null,
    lastSuccessAt: null,
    lastFailureAt: null,
    nextCheckAt: '2027-01-01T12:05:00Z',
    createdAt: '2027-01-01T10:00:00Z',
    updatedAt: '2027-01-01T12:00:00Z',
  },
];

function renderAlerts(email = 'alerts.owner@example.com') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider
        value={{
          isAuthenticated: true,
          isLoading: false,
          userType: 'user',
          user: { id: 10, email, firstname: 'Alex', lastname: 'Gouda' },
          login: vi.fn(),
          logout: vi.fn(),
          refreshUser: vi.fn(),
        }}
      >
        <MemoryRouter initialEntries={['/notifications']}>
          <Routes>
            <Route path="/notifications" element={<Notifications />} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  localStorage.clear();
  useMonitorStore.setState({ notice: '' });
});

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

it('shows loading skeleton while monitors are fetching', () => {
  request.mockReturnValue(new Promise(() => {}));
  renderAlerts();

  expect(screen.getByLabelText('Loading table')).toBeInTheDocument();
  expect(screen.getByTestId('alert-account-email')).toHaveTextContent(
    'alerts.owner@example.com'
  );
});

it('shows error state with retry and reloads monitors on retry', async () => {
  let monitorAttempts = 0;
  request.mockImplementation(async ({ url }) => {
    if (url === '/alert-settings') return { data: defaultSettings };
    monitorAttempts++;
    if (monitorAttempts === 1) throw new Error('Backend down');
    return { data: [sampleMonitors[0]] };
  });

  renderAlerts();

  await screen.findByText('Couldn’t load monitors');
  expect(screen.getByText('Backend down')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  await screen.findByText('User Service API');
});

it('shows empty state with Add Monitor link when there are no monitors', async () => {
  request.mockImplementation(async ({ url }) => {
    if (url === '/alert-settings') return { data: defaultSettings };
    return { data: [] };
  });
  renderAlerts();

  await screen.findByText('No monitors yet');
  const addLinks = screen.getAllByRole('link', { name: /Add Monitor/i });
  expect(addLinks.length).toBeGreaterThanOrEqual(1);
  expect(addLinks[0]).toHaveAttribute('href', '/monitors/new');
});

it('loads real settings & monitors, removes Slack, keeps timing disabled, and saves only changed fields', async () => {
  request.mockImplementation(async ({ method, url, data }) => {
    if (method === 'GET' && url === '/alert-settings') {
      return { data: defaultSettings };
    }
    if (method === 'GET' && url?.startsWith('/monitors?')) {
      return { data: sampleMonitors };
    }
    if (method === 'PATCH' && url === '/alert-settings') {
      return { data: { ...defaultSettings, ...(data as object) } };
    }
    if (method === 'PATCH' && url === '/monitors/2') {
      return {
        data: { ...sampleMonitors[1], ...(data as object) },
      };
    }
    throw new Error(`Unexpected request: ${method} ${url}`);
  });

  renderAlerts('real.user@company.com');
  await screen.findByText('User Service API');

  // Slack removed
  expect(screen.queryByRole('switch', { name: /Slack alerts/i })).toBeNull();
  expect(screen.queryByLabelText('Slack channel')).toBeNull();
  expect(screen.queryByText('Slack')).toBeNull();

  // Save & Cancel initially disabled
  expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();

  // Live toggles work and update Alert Rule dynamically
  const recoveryToggle = screen.getByRole('switch', {
    name: 'API Recovered alerts',
  });
  expect(recoveryToggle).toBeEnabled();
  expect(recoveryToggle).toHaveAttribute('aria-checked', 'true');
  fireEvent.click(recoveryToggle);
  expect(recoveryToggle).toHaveAttribute('aria-checked', 'false');
  expect(screen.getAllByText('Down only')).toHaveLength(2);
  expect(screen.getByText('Paused, no alerts')).toBeInTheDocument();

  // Mute Payment API monitor
  const paymentCheckbox = screen.getByRole('checkbox', {
    name: 'Payment API alerts enabled',
  });
  fireEvent.click(paymentCheckbox);
  expect(paymentCheckbox).not.toBeChecked();
  expect(screen.getByText('Alerts muted')).toBeInTheDocument();

  // 3-dot menu has View and Edit links
  const trigger = screen.getByLabelText('Actions for Payment API');
  fireEvent.click(trigger);
  const details = trigger.closest('details');
  expect(details).not.toBeNull();
  await waitFor(() => {
    expect(details).toHaveAttribute('open');
    const menu = within(details!);
    expect(menu.getByRole('link', { name: 'View' })).toHaveAttribute(
      'href',
      '/monitors/2'
    );
    expect(menu.getByRole('link', { name: 'Edit' })).toHaveAttribute(
      'href',
      '/monitors/2/edit'
    );
  });

  // Notification Timing still disabled with no fake values
  expect(screen.getByLabelText('Notify on')).toBeDisabled();
  expect(screen.getByLabelText('Repeat alerts (if unresolved)')).toBeDisabled();
  expect(screen.getByRole('switch', { name: /Quiet hours/i })).toBeDisabled();
  expect(screen.getByLabelText('Quiet hours start')).toBeDisabled();
  expect(screen.getByLabelText('Quiet hours end')).toBeDisabled();
  expect(screen.queryByText('10:00 PM')).toBeNull();
  expect(screen.queryByText('7:00 AM')).toBeNull();

  // Save sends ONLY changed fields
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
  await waitFor(() => {
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'PATCH',
        url: '/alert-settings',
        data: { notifyOnRecovery: false },
      })
    );
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'PATCH',
        url: '/monitors/2',
        data: { alertsEnabled: false },
      })
    );
    expect(useMonitorStore.getState().notice).toBe('Alert settings saved.');
  });

  // Nothing saved in localStorage
  expect(localStorage.length).toBe(0);
});

it('resets unsaved changes when Cancel is clicked', async () => {
  request.mockImplementation(async ({ url }) => {
    if (url === '/alert-settings') return { data: defaultSettings };
    return { data: [sampleMonitors[0]] };
  });

  renderAlerts();
  await screen.findByText('User Service API');

  const emailToggle = screen.getByRole('switch', { name: 'Email alerts' });
  fireEvent.click(emailToggle);
  expect(emailToggle).toHaveAttribute('aria-checked', 'false');
  expect(screen.getByText('Email off')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(emailToggle).toHaveAttribute('aria-checked', 'true');
  expect(screen.getByText('Down & Recovery')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
});

it('shows error feedback and preserves draft if saving fails', async () => {
  request.mockImplementation(async ({ method, url }) => {
    if (method === 'GET' && url === '/alert-settings') {
      return { data: defaultSettings };
    }
    if (method === 'GET' && url?.startsWith('/monitors?')) {
      return { data: [sampleMonitors[0]] };
    }
    if (method === 'PATCH' && url === '/alert-settings') {
      throw new Error('Could not save settings');
    }
    throw new Error(`Unexpected request: ${method} ${url}`);
  });

  renderAlerts();
  await screen.findByText('User Service API');

  const downToggle = screen.getByRole('switch', { name: 'API Down alerts' });
  fireEvent.click(downToggle);
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

  await screen.findByText('Could not save settings');
  expect(downToggle).toHaveAttribute('aria-checked', 'false');
  expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled();
});
