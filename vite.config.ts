import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
	plugins: [
		react(),
		// Eliminate font flash: preload font files AND register @font-face in static HTML.
		// Grafana's GlobalStyles registers @font-face via Emotion at runtime (after React mounts),
		// which causes FOUT. By putting both preload hints and @font-face in the HTML <head>,
		// the browser has everything it needs from first paint.
		{
			name: 'preload-fonts',
			transformIndexHtml() {
				const fontBase = '/fonts/';
				return [
					{
						tag: 'link',
						attrs: {
							rel: 'preload',
							as: 'font',
							type: 'font/woff2',
							href: `${fontBase}inter/Inter-Regular.woff2`,
							crossorigin: '',
						},
						injectTo: 'head-prepend',
					},
					{
						tag: 'link',
						attrs: {
							rel: 'preload',
							as: 'font',
							type: 'font/woff2',
							href: `${fontBase}inter/Inter-Medium.woff2`,
							crossorigin: '',
						},
						injectTo: 'head-prepend',
					},
					{
						tag: 'style',
						children: [
							// font-display: optional — use the font if cached/preloaded, otherwise stick with
							// system font for this page load. No swap = no flash. Preload ensures the font is
							// available on every load after the first.
							`@font-face { font-family: "Inter"; font-style: normal; font-weight: 400; font-display: optional; src: url("${fontBase}inter/Inter-Regular.woff2") format("woff2"); }`,
							`@font-face { font-family: "Inter"; font-style: normal; font-weight: 500; font-display: optional; src: url("${fontBase}inter/Inter-Medium.woff2") format("woff2"); }`,
							`@font-face { font-family: "Inter"; font-style: italic; font-weight: 400; font-display: optional; src: url("${fontBase}inter/Inter-Italic.woff2") format("woff2"); }`,
							`@font-face { font-family: "Inter"; font-style: italic; font-weight: 500; font-display: optional; src: url("${fontBase}inter/Inter-MediumItalic.woff2") format("woff2"); }`,
							`@font-face { font-family: "Roboto Mono"; font-style: normal; font-weight: 400; font-display: optional; src: url("${fontBase}roboto/L0xTDF4xlVMF-BfR8bXMIhJHg45mwgGEFl0_3vrtSM1J-gEPT5Ese6hmHSh0mQ.woff2") format("woff2"); }`,
							`@font-face { font-family: "Roboto Mono"; font-style: normal; font-weight: 500; font-display: optional; src: url("${fontBase}roboto/L0xTDF4xlVMF-BfR8bXMIhJHg45mwgGEFl0_3vrtSM1J-gEPT5Ese6hmHSh0mQ.woff2") format("woff2"); }`,
							`html, body { font-family: Inter, system-ui, sans-serif; }`,
						].join('\n'),
						injectTo: 'head-prepend',
					},
				];
			},
		},
		// Inject lo-fi skin styles directly into HTML before first paint (no flash).
		// Dev: reads prototype.json from project root.
		// Prod: reads public/metadata.json (generated at build time).
		{
			name: 'lofi-skin',
			transformIndexHtml(html) {
				try {
					const configPath =
						mode === 'production'
							? join(__dirname, 'public', 'metadata.json')
							: join(__dirname, 'prototype.json');
					if (existsSync(configPath)) {
						const config = JSON.parse(readFileSync(configPath, 'utf-8'));
						if (config.skin === 'lofi') {
							const bg = '#f7f7f8';
							const fg = '#27272a';
							html = html.replace(
								'<html lang="en">',
								`<html lang="en" class="lofi" style="background:${bg};color:${fg}">`,
							);
							html = html.replace('<body>', `<body style="background:${bg};color:${fg}">`);
							return html;
						}
					}
				} catch {
					/* no config — default skin */
				}
				return html;
			},
		},
		// Custom plugin to inject page title at build time
		mode === 'production' && {
			name: 'inject-title',
			transformIndexHtml() {
				try {
					// Read metadata.json to get prototype name and username
					const metadataPath = join(__dirname, 'public', 'metadata.json');
					if (existsSync(metadataPath)) {
						const metadata = JSON.parse(readFileSync(metadataPath, 'utf-8'));
						const prototypeName = metadata.name || 'Prototype';
						const username = metadata.username;

						// Generate title: "{prototype-name} | {username}" or just "{prototype-name}"
						const title = username ? `${prototypeName} | ${username}` : prototypeName;

						return [
							{
								tag: 'title',
								children: title,
							},
						];
					}
				} catch (error) {
					console.warn('Could not inject title:', error);
				}
				return [];
			},
		},
		// Custom plugin to copy prototype-specific assets in production builds
		mode === 'production' && {
			name: 'copy-prototype-assets',
			closeBundle() {
				const copyDir = (src: string, dest: string) => {
					if (existsSync(src)) {
						mkdirSync(dest, { recursive: true });
						const entries = readdirSync(src, { withFileTypes: true });
						entries.forEach((entry) => {
							const srcPath = join(src, entry.name);
							const destPath = join(dest, entry.name);
							if (entry.isDirectory()) {
								copyDir(srcPath, destPath);
							} else {
								copyFileSync(srcPath, destPath);
							}
						});
					}
				};

				// Copy custom icons
				const iconsSource = join(__dirname, 'public', 'custom-icons');
				const iconsDest = join(__dirname, 'dist', 'build', 'img', 'icons', 'custom');

				if (existsSync(iconsSource)) {
					mkdirSync(iconsDest, { recursive: true });
					const files = readdirSync(iconsSource).filter((f) => f.endsWith('.svg'));
					files.forEach((file) => {
						copyFileSync(join(iconsSource, file), join(iconsDest, file));
					});
					if (files.length > 0) {
						console.log(`✓ Copied ${files.length} prototype-specific custom icon(s)`);
					}
				}

				// Copy Grafana icons for local preview testing
				// Note: On deployed gh-pages, these come from the root domain (shared via CI)
				const grafanaIconsSource = join(__dirname, 'public', 'build');
				const grafanaIconsDest = join(__dirname, 'dist', 'build');
				copyDir(grafanaIconsSource, grafanaIconsDest);
				console.log('✓ Copied Grafana icons for local preview');

				// Copy fonts for local preview testing
				// Note: On deployed gh-pages, fonts come from the root domain (shared via CI)
				const fontsSource = join(__dirname, 'public', 'fonts');
				const fontsDest = join(__dirname, 'dist', 'fonts');
				copyDir(fontsSource, fontsDest);
				console.log('✓ Copied fonts for local preview');

				// Copy metadata.json if it exists
				const metadataSource = join(__dirname, 'public', 'metadata.json');
				const metadataDest = join(__dirname, 'dist', 'metadata.json');
				if (existsSync(metadataSource)) {
					copyFileSync(metadataSource, metadataDest);
					console.log('✓ Copied prototype metadata');
				}
			},
		},
	].filter(Boolean),
	resolve: {
		alias: {
			'@': join(__dirname, 'src'),
		},
	},
	define: (() => {
		try {
			const configPath =
				mode === 'production'
					? join(__dirname, 'public', 'metadata.json')
					: join(__dirname, 'prototype.json');
			if (existsSync(configPath)) {
				const config = JSON.parse(readFileSync(configPath, 'utf-8'));
				return { __LOFI_SKIN__: config.skin === 'lofi' };
			}
		} catch {
			/* no config — default skin */
		}
		return { __LOFI_SKIN__: false };
	})(),
	base: mode === 'production' ? './' : '/',
	server: {
		port: parseInt(process.env.VITE_PORT || '5200', 10),
	},
	build: {
		// Don't auto-copy public dir in production (we handle it manually in the plugin)
		// This allows us to:
		//   - Copy icons/fonts for local preview testing
		//   - Let gh-pages CI provide icons/fonts from root domain (shared across prototypes)
		//   - Copy prototype-specific assets (custom icons, metadata)
		copyPublicDir: mode === 'development',
	},
}));
