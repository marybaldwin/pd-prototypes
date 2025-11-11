import { execSync } from 'child_process';
import { existsSync } from 'fs';

function git(args: string) {
  return execSync(`git ${args}`, { encoding: 'utf8' }).trim();
}

function changedDepFiles(): boolean {
  let base = '';
  try {
    base = 'HEAD@{1}';
    git(`rev-parse --verify ${base}`);
  } catch {
    base = 'HEAD~1';
  }

  let diffList = '';
  try {
    diffList = git(`diff --name-only ${base} HEAD`);
  } catch {
    return false;
  }

  const files = diffList.split('\n').filter(Boolean);
  const targets = new Set(['package.json', 'package-lock.json', 'pnpm-lock.yaml', 'yarn.lock']);
  return files.some((f) => targets.has(f));
}

function main() {
  if (!existsSync('.git')) return;

  if (changedDepFiles()) {
    console.log('[post-change] Dependency files changed → installing…');
    try {
      execSync('npm install', { stdio: 'inherit' });
      console.log('[post-change] Done.');
    } catch (e) {
      console.error('[post-change] Failed to install deps:', e);
      process.exit(1);
    }
  } else {
    console.log('[post-change] No dependency changes detected.');
  }
}

main();
