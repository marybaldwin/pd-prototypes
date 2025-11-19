import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [react()],
	test: {
		globals: true,
		environment: 'node', // Default to node
		// Use different environments based on file location
		environmentMatchGlobs: [
			['src/**', 'jsdom'],
			['server/**', 'node'],
		],
		include: ['**/*.test.ts', '**/*.test.tsx'],
		exclude: ['node_modules', 'dist', 'build'],
		setupFiles: [],
		coverage: {
			provider: 'v8',
			reporter: ['text', 'html', 'lcov'],
			include: ['server/**/*.ts', 'src/**/*.{ts,tsx}'],
			exclude: [
				'**/*.test.ts',
				'**/*.test.tsx',
				'server/index.ts',
				'src/main.tsx', // Entry point
				'src/vite-env.d.ts',
			],
		},
	},
});
