import * as Sentry from '@sentry/react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { initObservability } from './lib/observability';
import './styles.css';

initObservability();

const container = document.getElementById('root');
if (!container) {
  throw new Error('Root container #root is missing from index.html.');
}

createRoot(container).render(
  <StrictMode>
    <Sentry.ErrorBoundary
      fallback={
        <main className="app-shell">
          <div className="alert-error" role="alert">
            Unexpected runtime error captured by Sentry ErrorBoundary. Please reload the page.
          </div>
        </main>
      }
    >
      <App />
    </Sentry.ErrorBoundary>
  </StrictMode>,
);
