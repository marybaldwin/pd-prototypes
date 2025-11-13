import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { copyFileSync, mkdirSync, readdirSync, existsSync } from 'fs';
import { join } from 'path';

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    // Custom plugin to copy prototype-specific icons in production builds
    mode === 'production' && {
      name: 'copy-prototype-icons',
      closeBundle() {
        const source = join(__dirname, 'public', 'custom-icons');
        const dest = join(__dirname, 'dist', 'build', 'img', 'icons', 'custom');
        
        if (existsSync(source)) {
          mkdirSync(dest, { recursive: true });
          const files = readdirSync(source).filter(f => f.endsWith('.svg'));
          files.forEach(file => {
            copyFileSync(join(source, file), join(dest, file));
          });
          if (files.length > 0) {
            console.log(`✓ Copied ${files.length} prototype-specific custom icon(s)`);
          }
        }
      }
    }
  ].filter(Boolean),
  base: mode === 'production' ? './' : '/',
  server: {
    port: parseInt(process.env.VITE_PORT || "5200", 10),
  },
  build: {
    // Don't copy public/build to dist in production
    // Grafana icons are deployed separately to the root of gh-pages for sharing across prototypes
    // Prototype-specific custom icons are copied via the plugin above
    copyPublicDir: mode === 'development'
  }
}));
