import { type JSX } from 'react';
import DynamicForm from '@/components/Form';
import { signupFormConfig } from '@/config';
import type { ISignupFormSubmitData } from '@/interface';

export default function Signup(): JSX.Element {
  const handleFormSubmit = (data: ISignupFormSubmitData) => {
    console.log('Demo Form Submitted:', data);
  };

  return (
    <div>
      <h1>Signup Form</h1>
      <DynamicForm fields={signupFormConfig} onSubmit={handleFormSubmit} />
    </div>
  );
}
