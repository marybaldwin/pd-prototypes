import { createHash } from 'crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { execSync } from 'child_process';
import { join } from 'path';

const lockFiles = ['package-lock.json'];
const projectRoot = process.cwd();
const cacheDir = join(projectRoot, '.cache');
const hashFile = join(cacheDir, 'lock.hash');
const nodeModules = join(projectRoot, 'node_modules');

function fileHash(path: string) {
  const buf = readFileSync(path);
  return createHash('sha256').update(buf).digest('hex');
}

function getLockFile(): string | null {
  for (const lf of lockFiles) {
    if (existsSync(join(projectRoot, lf))) return lf;
  }
  return null;
}

function main(): boolean {
  const lock = getLockFile();
  if (!lock) {
    console.log('[ensure-deps] No lockfile found; skipping.');
    return false;
  }

  const lockPath = join(projectRoot, lock);
  const current = fileHash(lockPath);

  if (!existsSync(cacheDir)) mkdirSync(cacheDir, { recursive: true });
  const previous = existsSync(hashFile) ? readFileSync(hashFile, 'utf8').trim() : '';

  const needsInstall =
    !existsSync(nodeModules) ||
    previous !== current;

  if (!needsInstall) {
    console.log('[ensure-deps] Dependencies up to date.');
    // Still check for version mismatches even if we don't install
    return false; // Indicate no install happened
  }

  console.log('[ensure-deps] Installing dependencies…');
  try {
    execSync('npm install', { stdio: 'inherit' });
    writeFileSync(hashFile, current, 'utf8');
    console.log('[ensure-deps] Done.');
    return true; // Indicate install happened
  } catch (e) {
    console.error('[ensure-deps] Failed:', e);
    process.exit(1);
  }
}

async function checkVersions() {
  try {
    const { checkVersionMismatch } = await import('./check-version-mismatch.js');
    checkVersionMismatch();
  } catch (e) {
    // Silently skip if check fails
  }
}

async function run() {
  main();
  await checkVersions();
}

run();
