import { it, vi, expect } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import MonitorForm from './index';
import { api } from '@/api/sentinel';
vi.mock('../Monitors', () => ({ default: () => null }));
vi.mock('@/api/sentinel', () => ({ api: { createMonitor: vi.fn() } }));
it('validates steps and submits only server settings on review', async () => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  vi.mocked(api.createMonitor).mockRejectedValue(new Error('Limit reached'));
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <MonitorForm />
      </MemoryRouter>
    </QueryClientProvider>
  );
  const next = async () =>
    fireEvent.click(await screen.findByRole('button', { name: /Next:/ }));
  await next();
  await screen.findByText('Enter a monitor name.');
  fireEvent.change(screen.getByPlaceholderText('e.g. User Service API'), {
    target: { value: 'Example' },
  });
  fireEvent.change(
    screen.getByPlaceholderText('https://api.example.com/v1/users'),
    { target: { value: 'https://example.com' } }
  );
  await next();
  await screen.findByRole('heading', { name: 'Checks & Thresholds' });
  await next();
  await screen.findByRole('heading', { name: 'Alert Settings' });
  await next();
  expect(api.createMonitor).not.toHaveBeenCalled();
  fireEvent.click(
    await screen.findByRole('button', { name: 'Create Monitor' })
  );
  await waitFor(() =>
    expect(api.createMonitor).toHaveBeenCalledWith({
      name: 'Example',
      url: 'https://example.com',
      method: 'GET',
      timeoutMs: 5000,
      intervalSeconds: 300,
      expectedStatusMin: 200,
      expectedStatusMax: 299,
      failureThreshold: 3,
    })
  );
  expect(await screen.findByText('Limit reached')).toBeInTheDocument();
}, 15000);
