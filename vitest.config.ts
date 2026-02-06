import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [react()],
	test: {
		globals: true,
		environment: 'node',
		environmentMatchGlobs: [['src/**', 'jsdom']],
		include: ['**/*.test.ts', '**/*.test.tsx'],
		exclude: ['node_modules', 'dist', 'build'],
		setupFiles: [],
		coverage: {
			provider: 'v8',
			reporter: ['text', 'html', 'lcov'],
			include: ['scripts/**/*.ts', 'src/**/*.{ts,tsx}'],
			exclude: [
				'**/*.test.ts',
				'**/*.test.tsx',
				'src/main.tsx',
				'src/vite-env.d.ts',
			],
		},
	},
});
