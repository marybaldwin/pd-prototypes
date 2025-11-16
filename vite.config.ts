import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { copyFileSync, mkdirSync, readdirSync, existsSync, readFileSync } from 'fs';
import { join } from 'path';

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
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
            entries.forEach(entry => {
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
          const files = readdirSync(iconsSource).filter(f => f.endsWith('.svg'));
          files.forEach(file => {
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
      }
    }
  ].filter(Boolean),
  base: mode === 'production' ? './' : '/',
  server: {
    port: parseInt(process.env.VITE_PORT || "5200", 10),
  },
  build: {
    // Don't auto-copy public dir in production (we handle it manually in the plugin)
    // This allows us to:
    //   - Copy icons/fonts for local preview testing
    //   - Let gh-pages CI provide icons/fonts from root domain (shared across prototypes)
    //   - Copy prototype-specific assets (custom icons, metadata)
    copyPublicDir: mode === 'development'
  }
}));
