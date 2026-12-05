import { StrictMode, lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

const isDevEmulator =
  import.meta.env.DEV &&
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).has('emulator');

const DevMobileEmulator = isDevEmulator
  ? lazy(() =>
      import('./components/DevMobileEmulator').then((m) => ({ default: m.DevMobileEmulator }))
    )
  : null;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {DevMobileEmulator ? (
      <Suspense fallback={null}>
        <DevMobileEmulator />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>
);
