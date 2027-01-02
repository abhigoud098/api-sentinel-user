import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import './App.css';
import App from './App.tsx';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient.ts';
import AuthProvider from './provider/AuthProvider.tsx';

// Text inputs can match :focus-visible even after a mouse click.
document.addEventListener(
  'pointerdown',
  () => {
    document.documentElement.dataset.pointerFocus = '';
  },
  true
);
document.addEventListener(
  'keydown',
  (event) => {
    if (event.key === 'Tab')
      delete document.documentElement.dataset.pointerFocus;
  },
  true
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>
);
