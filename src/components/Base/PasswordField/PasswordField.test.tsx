import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import PasswordField from './index';

it('shows and hides the password without losing the typed value', async () => {
  const user = userEvent.setup();
  render(<PasswordField />);
  const input = screen.getByLabelText('Password');
  expect(input).toHaveAttribute('type', 'password');
  await user.type(input, 'Example1!');

  await user.click(screen.getByRole('button', { name: 'Show Password' }));
  expect(input).toHaveAttribute('type', 'text');
  expect(input).toHaveValue('Example1!');

  await user.click(screen.getByRole('button', { name: 'Hide Password' }));
  expect(input).toHaveAttribute('type', 'password');
  expect(input).toHaveValue('Example1!');
});

it('replaces the hint with an alert and marks the field invalid on error', () => {
  const hint = 'Use at least 8 characters';
  const { rerender } = render(<PasswordField hint={hint} />);
  expect(screen.getByText(hint)).toBeVisible();

  rerender(<PasswordField hint={hint} error="Too short" />);
  expect(screen.getByLabelText('Password')).toHaveAttribute(
    'aria-invalid',
    'true'
  );
  expect(screen.getByRole('alert')).toHaveTextContent('Too short');
  expect(screen.queryByText(hint)).not.toBeInTheDocument();
});
