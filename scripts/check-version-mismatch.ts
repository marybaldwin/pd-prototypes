import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'url';

const projectRoot = process.cwd();
const packageLockPath = join(projectRoot, 'package-lock.json');
const grafanaUiPackagePath = join(projectRoot, 'node_modules', '@grafana', 'ui', 'package.json');

interface LockFileStructure {
  packages?: {
    'node_modules/@grafana/ui'?: {
      version?: string;
    };
  };
}

interface PackageJson {
  version?: string;
}

function getLockedVersion(): string | null {
  if (!existsSync(packageLockPath)) {
    return null;
  }

  try {
    const lockContent = readFileSync(packageLockPath, 'utf8');
    const lockData: LockFileStructure = JSON.parse(lockContent);
    
    const grafanaUiEntry = lockData.packages?.['node_modules/@grafana/ui'];
    return grafanaUiEntry?.version || null;
  } catch (error) {
    console.error('[version-check] Failed to read package-lock.json:', error);
    return null;
  }
}

function getInstalledVersion(): string | null {
  if (!existsSync(grafanaUiPackagePath)) {
    return null;
  }

  try {
    const packageContent = readFileSync(grafanaUiPackagePath, 'utf8');
    const packageData: PackageJson = JSON.parse(packageContent);
    return packageData.version || null;
  } catch (error) {
    console.error('[version-check] Failed to read @grafana/ui package.json:', error);
    return null;
  }
}

function formatWarning(lockedVersion: string, installedVersion: string): string {
  const border = '═'.repeat(70);
  const lines = [
    '',
    `╔${border}╗`,
    '║                      ⚠️  VERSION MISMATCH DETECTED                      ║',
    `╠${border}╣`,
    '║                                                                      ║',
    `║  Package:           @grafana/ui                                      ║`,
    `║  Locked version:    ${lockedVersion.padEnd(46)} ║`,
    `║  Installed version: ${installedVersion.padEnd(46)} ║`,
    '║                                                                      ║',
    `╠${border}╣`,
    '║  Your installed dependencies may not match this branch\'s lock file.  ║',
    '║  This could cause visual/behavioral differences from deployed builds.║',
    '║                                                                      ║',
    '║  To fix: Run `npm install` to sync with the lock file.              ║',
    '║  Or continue if you want to develop with the current version.       ║',
    `╚${border}╝`,
    '',
  ];
  return lines.join('\n');
}

export function checkVersionMismatch(): boolean {
  const lockedVersion = getLockedVersion();
  const installedVersion = getInstalledVersion();

  // If we can't determine versions, don't warn
  if (!lockedVersion || !installedVersion) {
    return false;
  }

  // Check if versions match
  if (lockedVersion !== installedVersion) {
    console.warn(formatWarning(lockedVersion, installedVersion));
    return true;
  }

  return false;
}

// Run check if executed directly (ES module compatible)
const __filename = fileURLToPath(import.meta.url);
const isMainModule = process.argv[1] === __filename;

if (isMainModule) {
  checkVersionMismatch();
  // Always exit successfully (non-blocking)
  process.exit(0);
}

