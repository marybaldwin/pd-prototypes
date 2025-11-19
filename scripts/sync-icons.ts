import { mkdirSync, existsSync, readdirSync, rmSync, copyFileSync } from 'fs';
import { join } from 'path';
import { execSync } from 'child_process';

const GRAFANA_REPO = 'https://github.com/grafana/grafana.git';
const ICONS_PATH = 'public/img/icons';
const TEMP_DIR = '/tmp/grafana-icons-temp';
const PROJECT_ROOT = process.cwd(); // Save project root before changing directory
const TARGET_BASE = join(PROJECT_ROOT, 'public', 'build', 'img', 'icons');

// Check if icons already exist (skip if already downloaded)
if (existsSync(TARGET_BASE)) {
  const monoDir = join(TARGET_BASE, 'mono');
  if (existsSync(monoDir)) {
    const monoIcons = readdirSync(monoDir).filter(f => f.endsWith('.svg'));
    if (monoIcons.length > 10) {
      console.log('✓ Icons already present, skipping download.');
      process.exit(0);
    }
  }
}

console.log('Downloading official Grafana icons from GitHub...\n');

try {
  // Clone only the icons directory using sparse checkout
  console.log('Setting up sparse checkout...');
  rmSync(TEMP_DIR, { recursive: true, force: true });
  mkdirSync(TEMP_DIR, { recursive: true });
  
  execSync(`git clone --depth 1 --filter=blob:none --sparse ${GRAFANA_REPO} ${TEMP_DIR}`, { 
    stdio: 'inherit' 
  });
  
  process.chdir(TEMP_DIR);
  execSync(`git sparse-checkout set ${ICONS_PATH}`, { stdio: 'inherit' });
  
  console.log('\n✓ Downloaded Grafana repository\n');
  
  // Copy icons to target directories
  const iconDirs = ['unicons', 'mono', 'solid', 'custom'];
  let totalCopied = 0;
  
  for (const dir of iconDirs) {
    const sourceDir = join(TEMP_DIR, ICONS_PATH, dir);
    const targetDir = join(TARGET_BASE, dir);
    
    try {
      mkdirSync(targetDir, { recursive: true });
      
      if (existsSync(sourceDir)) {
        const files = readdirSync(sourceDir).filter(f => f.endsWith('.svg'));
        
        for (const file of files) {
          const sourcePath = join(sourceDir, file);
          const targetPath = join(targetDir, file);
          copyFileSync(sourcePath, targetPath);
        }
        
        const count = files.length;
        console.log(`✓ ${dir}: ${count} icons`);
        totalCopied += count;
      } else {
        console.log(`  ${dir}: Directory not found, skipping`);
      }
    } catch (error) {
      console.log(`  ${dir}: No icons found or error copying`);
    }
  }
  
  console.log(`\n✅ Successfully copied ${totalCopied} official Grafana icons!`);
  
  // Copy prototype-specific custom icons for local development
  const prototypeIconsSource = join(PROJECT_ROOT, 'public', 'custom-icons');
  const customIconsTarget = join(TARGET_BASE, 'custom');
  
  if (existsSync(prototypeIconsSource)) {
    try {
      const protoFiles = readdirSync(prototypeIconsSource).filter(f => f.endsWith('.svg'));
      
      if (protoFiles.length > 0) {
        for (const file of protoFiles) {
          const sourcePath = join(prototypeIconsSource, file);
          const targetPath = join(customIconsTarget, file);
          copyFileSync(sourcePath, targetPath);
        }
        console.log(`\n✅ Copied ${protoFiles.length} prototype-specific custom icon(s) for local dev`);
      }
    } catch (error) {
      // No custom icons, that's fine
    }
  }
  
  // Cleanup
  console.log('\nCleaning up...');
  rmSync(TEMP_DIR, { recursive: true, force: true });
  console.log('✓ Done!\n');
  
} catch (error) {
  console.error('Error downloading icons:', error.message);
  process.exit(1);
}
