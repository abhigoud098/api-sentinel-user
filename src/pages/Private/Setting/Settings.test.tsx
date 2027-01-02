import { it, expect, vi, afterEach, beforeEach } from 'vitest';
import {
  render,
  screen,
  fireEvent,
  waitFor,
  cleanup,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AxiosError, AxiosHeaders } from 'axios';
import Setting from './index';
import { AuthContext } from '@/context/AuthContext';
import client from '@/lib/axios';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import type { User } from '@/api/contracts';

vi.mock('@/lib/axios', () => ({ default: { request: vi.fn() } }));
const request = vi.mocked(client.request);

const sampleUser: User = {
  id: 7,
  firstname: 'Alex',
  lastname: 'Sharma',
  username: 'alexsharma',
  email: 'alex@example.com',
  dialCode: '+91',
  mobile: '+919876543210',
  profileImage: null,
  isVerified: true,
  country: 'IN',
  status: 'Active',
  createdAt: '2027-01-01T10:00:00Z',
  updatedAt: '2027-01-01T10:00:00Z',
};

const refreshUserMock = vi.fn().mockResolvedValue(undefined);

function axiosHttpError(
  status: number,
  data: unknown,
  headers?: Record<string, string>
) {
  const err = new AxiosError('Request failed');
  err.response = {
    status,
    statusText: String(status),
    data,
    headers: new AxiosHeaders(headers ?? {}),
    config: { headers: new AxiosHeaders() },
  };
  return err;
}

function renderSettings() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider
        value={{
          isAuthenticated: true,
          isLoading: false,
          user: {
            id: sampleUser.id,
            firstname: sampleUser.firstname,
            lastname: sampleUser.lastname,
            email: sampleUser.email,
          },
          userType: 'user',
          login: vi.fn().mockResolvedValue(true),
          logout: vi.fn().mockResolvedValue(undefined),
          refreshUser: refreshUserMock,
        }}
      >
        <MemoryRouter initialEntries={['/settings']}>
          <Setting />
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  localStorage.clear();
  usePreferencesStore.setState({
    timezone: 'Asia/Kolkata',
    dateFormat: 'locale',
    defaultIntervalSeconds: 300,
  });
  refreshUserMock.mockClear();
});

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

it('shows loading skeleton while profile is fetching', () => {
  request.mockReturnValue(new Promise(() => {}));
  renderSettings();
  expect(screen.getByLabelText('Loading profile')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument();
});

it('shows error state with retry when GET /users/me fails', async () => {
  let attempts = 0;
  request.mockImplementation(async ({ url }) => {
    if (url === '/users/me') {
      attempts++;
      if (attempts === 1) throw new Error('Server offline');
      return { data: sampleUser };
    }
    return { data: null };
  });

  renderSettings();
  await screen.findByText('Couldn’t load profile');

  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  await waitFor(() => {
    expect(screen.getByLabelText('First name')).toHaveValue('Alex');
  });
  expect(attempts).toBe(2);
});

it('loads profile, keeps email read-only, and sends only changed fields on PATCH', async () => {
  request.mockImplementation(async ({ method, url }) => {
    if (method === 'GET' && url === '/users/me') return { data: sampleUser };
    if (method === 'PATCH' && url === '/users/me') {
      return { data: { status: 'success' } };
    }
    return { data: null };
  });

  renderSettings();

  const firstnameInput = await screen.findByLabelText('First name');
  const lastnameInput = screen.getByLabelText('Last name');
  const emailInput = screen.getByLabelText('Email (cannot be changed here)');
  const countryInput = screen.getByLabelText('Country');
  const saveBtn = screen.getByRole('button', { name: 'Save profile' });

  expect(firstnameInput).toHaveValue('Alex');
  expect(lastnameInput).toHaveValue('Sharma');
  expect(emailInput).toHaveValue('alex@example.com');
  expect(emailInput).toBeDisabled();
  expect(emailInput).toHaveAttribute('readonly');
  expect(countryInput).toHaveValue('IN');
  expect(saveBtn).toBeDisabled();

  // Edit only first name and country
  fireEvent.change(firstnameInput, { target: { value: '  Rohan  ' } });
  fireEvent.change(countryInput, { target: { value: 'US' } });
  expect(saveBtn).toBeEnabled();

  fireEvent.click(saveBtn);

  await screen.findByText('Profile updated.');
  expect(request).toHaveBeenCalledWith(
    expect.objectContaining({
      method: 'PATCH',
      url: '/users/me',
      data: { firstname: 'Rohan', country: 'US' },
    })
  );
  expect(refreshUserMock).toHaveBeenCalledTimes(1);

  // Excluded sections must not exist
  expect(screen.queryByText(/profile photo/i)).not.toBeInTheDocument();
  expect(screen.queryByText(/delete account/i)).not.toBeInTheDocument();
  expect(screen.queryByText(/theme/i)).not.toBeInTheDocument();
  expect(screen.queryByText(/notification settings/i)).not.toBeInTheDocument();
  expect(screen.queryByText(/Mockup, sample data/i)).not.toBeInTheDocument();
});

it('validates empty required profile fields without calling PATCH', async () => {
  request.mockResolvedValue({ data: sampleUser });
  renderSettings();

  const firstnameInput = await screen.findByLabelText('First name');
  fireEvent.change(firstnameInput, { target: { value: '   ' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save profile' }));

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'First name is required.'
  );
  expect(request).not.toHaveBeenCalledWith(
    expect.objectContaining({ method: 'PATCH' })
  );
});

it('handles password validation errors, 500 Google/wrong-password message, and success', async () => {
  let callCount = 0;
  request.mockImplementation(async ({ method, url }) => {
    if (method === 'GET' && url === '/users/me') return { data: sampleUser };
    if (method === 'POST' && url === '/users/me/change-password') {
      callCount++;
      if (callCount === 1) {
        throw axiosHttpError(400, {
          message: [
            'newPassword is not strong enough',
            'newPassword must be longer than or equal to 8 characters',
          ],
        });
      }
      if (callCount === 2) {
        throw axiosHttpError(500, { message: 'Internal server error' });
      }
      return { data: { status: 'success' } };
    }
    return { data: null };
  });

  renderSettings();
  await screen.findByLabelText('First name');

  const currentInput = screen.getByLabelText('Current password');
  const newInput = screen.getByLabelText('New password');
  const submitBtn = screen.getByRole('button', { name: 'Update password' });

  expect(submitBtn).toBeDisabled();

  // Toggle visibility
  fireEvent.click(screen.getByLabelText('Show current password'));
  expect(currentInput).toHaveAttribute('type', 'text');
  fireEvent.click(screen.getByLabelText('Hide current password'));
  expect(currentInput).toHaveAttribute('type', 'password');

  fireEvent.change(currentInput, { target: { value: 'OldPass@1' } });
  fireEvent.change(newInput, { target: { value: 'weak' } });
  fireEvent.click(submitBtn);

  // 400 validation errors shown clearly
  expect(
    await screen.findByText('newPassword is not strong enough')
  ).toBeInTheDocument();
  expect(
    screen.getByText(
      'newPassword must be longer than or equal to 8 characters'
    )
  ).toBeInTheDocument();

  // 500 shows helpful wrong-password / Google-account guidance
  fireEvent.change(newInput, { target: { value: 'NewPass@123' } });
  fireEvent.click(submitBtn);
  expect(
    await screen.findByText(/signed in with Google/i)
  ).toBeInTheDocument();

  // Success clears both inputs and displays status
  fireEvent.click(submitBtn);
  await screen.findByText('Password updated.');
  expect(currentInput).toHaveValue('');
  expect(newInput).toHaveValue('');
});

it('saves display preferences only when clicking Save preferences', async () => {
  request.mockResolvedValue({ data: sampleUser });
  renderSettings();
  await screen.findByLabelText('First name');

  expect(screen.getAllByText(/Saved in this browser/i).length).toBeGreaterThan(
    0
  );

  const tzSelect = screen.getByLabelText('Time zone');
  const formatSelect = screen.getByLabelText('Date format');
  const intervalSelect = screen.getByLabelText('Default interval');
  const savePrefsBtn = screen.getByRole('button', {
    name: 'Save preferences',
  });

  expect(savePrefsBtn).toBeDisabled();

  fireEvent.change(tzSelect, { target: { value: 'UTC' } });
  fireEvent.change(formatSelect, { target: { value: 'iso' } });
  fireEvent.change(intervalSelect, { target: { value: '900' } });

  // Not yet committed until Save clicked
  expect(usePreferencesStore.getState().timezone).toBe('Asia/Kolkata');
  expect(savePrefsBtn).toBeEnabled();

  fireEvent.click(savePrefsBtn);

  await screen.findByText('Preferences saved.');
  expect(usePreferencesStore.getState().timezone).toBe('UTC');
  expect(usePreferencesStore.getState().dateFormat).toBe('iso');
  expect(usePreferencesStore.getState().defaultIntervalSeconds).toBe(900);
  expect(savePrefsBtn).toBeDisabled();
});
