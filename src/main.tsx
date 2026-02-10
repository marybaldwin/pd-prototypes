import ReactDOM from 'react-dom/client';
import App from './App';
import { ThemeProvider } from './ThemeProvider';
import './styles.css';

// Apply lo-fi skin class when prototype declares skin: "lofi".
// Dev: reads prototype.json from project root (served by Vite).
// Prod: reads metadata.json (generated at build time, includes skin field).
const skinSource = import.meta.env.DEV ? './prototype.json' : './metadata.json';
fetch(skinSource)
	.then((res) => (res.ok ? res.json() : null))
	.then((data) => {
		if (data?.skin === 'lofi') {
			document.documentElement.classList.add('lofi');
		}
	})
	.catch(() => {
		// No config available — use default skin
	});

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
