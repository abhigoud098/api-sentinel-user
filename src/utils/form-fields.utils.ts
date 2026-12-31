import type { IFieldConfig } from '@/interface';
import type { RegisterOptions } from 'react-hook-form';

// ✅ Text field
export const createTextField = <const Name extends string>(options: {
  name: Name;
  label: string;
  placeholder?: string;
  validation?: RegisterOptions;
}) =>
  ({
    name: options.name,
    label: options.label,
    type: 'text',
    placeholder: options.placeholder ?? `Enter ${options.label.toLowerCase()}`,
    validation: options.validation ?? {
      required: `${options.name} is required`,
      minLength: { value: 3, message: 'At least 3 chars' },
    },
  }) satisfies IFieldConfig;

// ✅ Email field
export const createEmailField = <const Name extends string>(options: {
  name: Name;
  label: string;
  placeholder?: string;
  validation?: RegisterOptions;
}) =>
  ({
    name: options.name,
    label: options.label,
    type: 'email',
    placeholder: options.placeholder ?? 'Enter your email',
    validation: options.validation ?? {
      required: `${options.label} is required`,
      pattern: {
        value: /^[^@ ]+@[^@ ]+\.[^@ .]{2,}$/,
        message: 'Please enter a valid email address',
      },
    },
  }) satisfies IFieldConfig;

// ✅ Password field
export const createPasswordField = <const Name extends string>(options: {
  name: Name;
  label: string;
  placeholder?: string;
  validation?: RegisterOptions;
}) =>
  ({
    name: options.name,
    label: options.label,
    type: 'password',
    placeholder: options.placeholder ?? 'Enter password',
    validation: options.validation ?? {
      required: `${options.label} is required`,
      minLength: { value: 6, message: 'Min 6 chars' },
    },
  }) satisfies IFieldConfig;

// ✅ Select field
export const createSelectField = <
  const Name extends string,
  Multiple extends boolean = false,
>(options: {
  name: Name;
  label: string;
  options: { label: string; value: string }[];
  multiple?: Multiple;
  validation?: RegisterOptions;
}) =>
  ({
    name: options.name,
    label: options.label,
    type: 'select',
    options: options.options,
    multiple: options.multiple ?? false,
    validation: options.validation ?? {
      required: `${options.label} is required`,
    },
  }) satisfies IFieldConfig;

// ✅ Textarea field
export const createTextareaField = <const Name extends string>(options: {
  name: Name;
  label: string;
  placeholder?: string;
  validation?: RegisterOptions;
}) =>
  ({
    name: options.name,
    label: options.label,
    type: 'textarea',
    placeholder: options.placeholder ?? `Enter ${options.label.toLowerCase()}`,
    validation: options.validation ?? {
      maxLength: { value: 200, message: 'Max 200 characters allowed' },
      required: `${options.label} is required`,
    },
  }) satisfies IFieldConfig;

// ✅ Checkbox field
export const createCheckboxField = <const Name extends string>(options: {
  name: Name;
  label: string;
  validation?: RegisterOptions;
}) =>
  ({
    name: options.name,
    label: options.label,
    type: 'checkbox',
    validation: options.validation ?? {
      required: `${options.label} is required`,
    },
  }) satisfies IFieldConfig;

// ✅ Radio field
export const createRadioField = <const Name extends string>(options: {
  name: Name;
  label: string;
  options: { label: string; value: string }[];
  validation?: RegisterOptions;
}) =>
  ({
    name: options.name,
    label: options.label,
    type: 'radio',
    options: options.options,
    validation: options.validation ?? {
      required: `${options.label} is required`,
    },
  }) satisfies IFieldConfig;

// ✅ Datepicker field
export const createDatepickerField = <const Name extends string>(options: {
  name: Name;
  label: string;
  validation?: RegisterOptions;
}) =>
  ({
    name: options.name,
    label: options.label,
    type: 'datepicker',
    validation: options.validation ?? {
      required: `${options.label} is required`,
    },
  }) satisfies IFieldConfig;

// ✅ File field
export const createFileField = <const Name extends string>(options: {
  name: Name;
  label: string;
  validation?: RegisterOptions;
}) =>
  ({
    name: options.name,
    label: options.label,
    type: 'file',
    validation: options.validation ?? {
      required: `${options.label} is required`,
    },
  }) satisfies IFieldConfig;

// ✅ Mobile field
export const createMobileField = <const Name extends string>(options: {
  name: Name;
  label: string;
  placeholder?: string;
  validation?: RegisterOptions;
}) =>
  ({
    name: options.name,
    label: options.label,
    type: 'mobile',
    placeholder: options.placeholder ?? 'Enter mobile number',
    validation: options.validation ?? {
      required: `${options.label} is required`,
      pattern: {
        value: /^[0-9]{6,14}$/, // simple regex for mobile number
        message: 'Please enter a valid mobile number',
      },
    },
  }) satisfies IFieldConfig;
