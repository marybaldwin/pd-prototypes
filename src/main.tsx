import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppThemeProvider } from './ThemeProvider';
import './styles.css';

// Configure Grafana UI to look for icons at /build/img/icons/
declare global {
  interface Window {
    __grafana_public_path__?: string;
  }
}
window.__grafana_public_path__ = '/';

const qc = new QueryClient({
  defaultOptions: {
    queries: { retry: 2, refetchOnWindowFocus: false }
  }
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <AppThemeProvider>
    <QueryClientProvider client={qc}>
      <App />
    </QueryClientProvider>
  </AppThemeProvider>
);
