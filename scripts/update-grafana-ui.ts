import { execSync } from 'child_process';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

const projectRoot = process.cwd();
const packageLockPath = join(projectRoot, 'package-lock.json');

interface LockFileStructure {
  packages?: {
    'node_modules/@grafana/ui'?: {
      version?: string;
    };
    'node_modules/@grafana/data'?: {
      version?: string;
    };
  };
}

function getCurrentVersions() {
  if (!existsSync(packageLockPath)) {
    return { ui: null, data: null };
  }

  try {
    const lockContent = readFileSync(packageLockPath, 'utf8');
    const lockData: LockFileStructure = JSON.parse(lockContent);
    
    return {
      ui: lockData.packages?.['node_modules/@grafana/ui']?.version || null,
      data: lockData.packages?.['node_modules/@grafana/data']?.version || null,
    };
  } catch (error) {
    return { ui: null, data: null };
  }
}

function main() {
  console.log('\n🔄 Updating @grafana dependencies to latest...\n');
  
  const before = getCurrentVersions();
  
  if (before.ui) {
    console.log(`Current @grafana/ui version: ${before.ui}`);
  }
  if (before.data) {
    console.log(`Current @grafana/data version: ${before.data}`);
  }
  
  console.log('\nInstalling latest versions...\n');
  
  try {
    // Update both @grafana packages to latest
    execSync('npm install @grafana/ui@latest @grafana/data@latest', { 
      stdio: 'inherit',
      cwd: projectRoot
    });
    
    const after = getCurrentVersions();
    
    console.log('\n✅ Update complete!\n');
    
    if (after.ui) {
      console.log(`@grafana/ui: ${before.ui || '?'} → ${after.ui}`);
    }
    if (after.data) {
      console.log(`@grafana/data: ${before.data || '?'} → ${after.data}`);
    }
    
    console.log('\nThe package-lock.json has been updated.');
    console.log('Don\'t forget to commit the changes if you\'re updating main branch.\n');
    
  } catch (error) {
    console.error('\n❌ Update failed:', error);
    process.exit(1);
  }
}

main();

