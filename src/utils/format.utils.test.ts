import { expect, it } from 'vitest';
import { formatUptime } from './format.utils';

it('distinguishes zero uptime from missing measurements', () => {
  expect(formatUptime(0)).toBe('0.00%');
  expect(formatUptime(null)).toBe('No data');
  expect(formatUptime(undefined)).toBe('No data');
  expect(formatUptime(NaN)).toBe('No data');
});
