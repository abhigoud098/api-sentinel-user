import { useState, type InputHTMLAttributes } from 'react';

interface PasswordFieldProps {
  id?: string;
  label?: string;
  value?: string;
  change?: (v: string) => void;
  error?: string;
  hint?: string;
  inputProps?: InputHTMLAttributes<HTMLInputElement>;
}

export default function PasswordField({
  id = 'new-password',
  label = 'Password',
  value,
  change,
  error,
  hint = 'Use at least 8 characters with uppercase, lowercase, a number and a symbol.',
  inputProps,
}: PasswordFieldProps) {
  const [visible, set] = useState(false);
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <div className="secret">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          autoComplete="new-password"
          required
          minLength={8}
          pattern="(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[^A-Za-z0-9\s]).{8,}"
          value={value}
          onChange={(e) => change?.(e.target.value)}
          aria-invalid={!!error}
          {...inputProps}
        />
        <button
          type="button"
          onClick={() => set(!visible)}
          aria-label={visible ? `Hide ${label}` : `Show ${label}`}
        >
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>
      {error ? (
        <small className="invalid" role="alert">
          {error}
        </small>
      ) : (
        hint && (
          <small className={value && value.length < 8 ? 'invalid' : ''}>
            {hint}
          </small>
        )
      )}
    </div>
  );
}
