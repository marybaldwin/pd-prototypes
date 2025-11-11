import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import { execSync } from 'child_process';

const GRAFANA_REPO = 'https://github.com/grafana/grafana.git';
const ICONS_PATH = 'public/img/icons';
const TEMP_DIR = '/tmp/grafana-icons-temp';
const TARGET_BASE = join(process.cwd(), 'public', 'build', 'img', 'icons');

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
  
  // Cleanup
  console.log('\nCleaning up...');
  execSync(`rm -rf ${TEMP_DIR}`, { stdio: 'ignore' });
  console.log('✓ Done!\n');
  
} catch (error) {
  console.error('Error downloading icons:', error.message);
  process.exit(1);
}


