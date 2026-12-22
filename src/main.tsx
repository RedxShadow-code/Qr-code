import './ensureReactRefreshPreamble';
import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { registerServiceWorker } from './services/serviceWorkerRegistration';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { initSentry } from './lib/sentry';

// Initialize Sentry Proactive Crash & Performance Telemetry
try {
  initSentry();
} catch (sentryErr) {
  console.warn('[Sentry] Error during initialization:', sentryErr);
}

// Initialize Service Worker safely
try {
  registerServiceWorker();
} catch (err) {
  console.warn('[PWA] Service worker registration bypassed:', err);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
