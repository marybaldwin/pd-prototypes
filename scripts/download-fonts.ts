import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Check if fonts already exist (skip if already downloaded)
const firstFontPath = join(process.cwd(), 'public/fonts/inter/Inter-Regular.woff2');
if (existsSync(firstFontPath)) {
  console.log('✓ Fonts already present, skipping download.');
  process.exit(0);
}

// Font files needed by Grafana UI GlobalStyles
const fonts = [
  {
    url: 'https://fonts.bunny.net/inter/files/inter-latin-400-normal.woff2',
    output: 'public/fonts/inter/Inter-Regular.woff2'
  },
  {
    url: 'https://fonts.bunny.net/inter/files/inter-latin-500-normal.woff2',
    output: 'public/fonts/inter/Inter-Medium.woff2'
  },
  {
    url: 'https://fonts.bunny.net/inter/files/inter-latin-400-italic.woff2',
    output: 'public/fonts/inter/Inter-Italic.woff2'
  },
  {
    url: 'https://fonts.bunny.net/inter/files/inter-latin-500-italic.woff2',
    output: 'public/fonts/inter/Inter-MediumItalic.woff2'
  },
  {
    url: 'https://fonts.bunny.net/roboto-mono/files/roboto-mono-latin-400-normal.woff2',
    output: 'public/fonts/roboto/L0xTDF4xlVMF-BfR8bXMIhJHg45mwgGEFl0_3vrtSM1J-gEPT5Ese6hmHSh0mQ.woff2'
  }
];

async function downloadFonts() {
  console.log('📥 Downloading fonts for Grafana UI...');
  
  for (const font of fonts) {
    const outputPath = join(__dirname, '..', font.output);
    const outputDir = dirname(outputPath);
    
    try {
      mkdirSync(outputDir, { recursive: true });
      
      console.log(`  Downloading ${font.url.split('/').pop()}...`);
      const response = await fetch(font.url);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const buffer = await response.arrayBuffer();
      writeFileSync(outputPath, Buffer.from(buffer));
      console.log(`  ✓ ${font.output}`);
    } catch (error) {
      console.error(`  ✗ Failed to download ${font.url}:`, error);
      process.exit(1);
    }
  }
  
  console.log('✓ All fonts downloaded successfully');
}

downloadFonts().catch((error) => {
  console.error('Failed to download fonts:', error);
  process.exit(1);
});
