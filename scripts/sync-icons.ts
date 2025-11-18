import { writeFileSync, mkdirSync, existsSync, readdirSync } from 'fs';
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
  execSync(`rm -rf ${TEMP_DIR}`, { stdio: 'ignore' });
  execSync(`mkdir -p ${TEMP_DIR}`);
  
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
      const result = execSync(`cp -r ${sourceDir}/*.svg ${targetDir}/ 2>&1 || echo "No files in ${dir}"`, { 
        encoding: 'utf8' 
      });
      
      const count = execSync(`ls ${targetDir}/*.svg 2>/dev/null | wc -l`, { encoding: 'utf8' }).trim();
      console.log(`✓ ${dir}: ${count} icons`);
      totalCopied += parseInt(count);
    } catch (error) {
      console.log(`  ${dir}: No icons found or already empty`);
    }
  }
  
  console.log(`\n✅ Successfully copied ${totalCopied} official Grafana icons!`);
  
  // Copy prototype-specific custom icons for local development
  const prototypeIconsSource = join(PROJECT_ROOT, 'public', 'custom-icons');
  const customIconsTarget = join(TARGET_BASE, 'custom');
  
  if (existsSync(prototypeIconsSource)) {
    try {
      const protoFiles = execSync(
        `ls ${prototypeIconsSource}/*.svg 2>/dev/null || true`,
        { encoding: 'utf8' }
      ).trim().split('\n').filter(f => f.endsWith('.svg'));
      
      if (protoFiles.length > 0) {
        protoFiles.forEach(file => {
          execSync(`cp ${file} ${customIconsTarget}/`);
        });
        console.log(`\n✅ Copied ${protoFiles.length} prototype-specific custom icon(s) for local dev`);
      }
    } catch (error) {
      // No custom icons, that's fine
    }
  }
  
  // Cleanup
  console.log('\nCleaning up...');
  execSync(`rm -rf ${TEMP_DIR}`, { stdio: 'ignore' });
  console.log('✓ Done!\n');
  
} catch (error) {
  console.error('Error downloading icons:', error.message);
  process.exit(1);
}
