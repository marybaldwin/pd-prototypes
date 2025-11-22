import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import ReactDOM from 'react-dom/client';
import App from './App';
import { AppThemeProvider } from './ThemeProvider';
import { ToastProvider } from './ToastProvider';
import './styles.css';

// Configure Grafana UI to look for icons and fonts
// Development: Served from /public/build/ and /public/fonts/
// Production (gh-pages): Icons and fonts deployed at root domain, shared across prototypes via CI
// Production (local preview): Icons and fonts copied for testing (but use root domain when deployed)
declare global {
	interface Window {
		__grafana_public_path__?: string;
	}
}

const isGitHubPages =
	typeof window !== 'undefined' && window.location.hostname.includes('github.io');

if (isGitHubPages) {
	// On gh-pages, point to root domain where CI deploys shared icons and fonts
	const hostname = window.location.hostname;
	window.__grafana_public_path__ = `https://${hostname}/`;
} else {
	// Development or local preview - use relative path
	window.__grafana_public_path__ = '/';
}

const qc = new QueryClient({
	defaultOptions: {
		queries: { retry: 2, refetchOnWindowFocus: false },
	},
});

// biome-ignore lint/style/noNonNullAssertion: root element is guaranteed to exist in index.html
ReactDOM.createRoot(document.getElementById('root')!).render(
	<AppThemeProvider>
		<QueryClientProvider client={qc}>
			<App />
			<ToastProvider />
		</QueryClientProvider>
	</AppThemeProvider>,
);
