import ReactDOM from 'react-dom/client';
import App from './App';
import { ThemeProvider } from './ThemeProvider';
import './styles.css';

// Configure Grafana UI to look for icons and fonts
// Development: Served from /public/build/ and /public/fonts/
// Production (gh-pages): Icons and fonts deployed at root domain, shared across prototypes via CI
declare global {
	interface Window {
		__grafana_public_path__?: string;
	}
}

const isGitHubPages =
	typeof window !== 'undefined' && window.location.hostname.includes('github.io');

if (isGitHubPages) {
	const hostname = window.location.hostname;
	window.__grafana_public_path__ = `https://${hostname}/`;
} else {
	window.__grafana_public_path__ = '/';
}

// biome-ignore lint/style/noNonNullAssertion: root element is guaranteed to exist in index.html
ReactDOM.createRoot(document.getElementById('root')!).render(
	<ThemeProvider>
		<App />
	</ThemeProvider>,
);
