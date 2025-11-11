import { execSync } from 'child_process';
import { existsSync, mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';

const huskyDir = join(process.cwd(), '.husky');

function ensureDir() {
  if (!existsSync(huskyDir)) mkdirSync(huskyDir, { recursive: true });
}

function addHook(name: string, script: string) {
  const path = join(huskyDir, name);
  if (existsSync(path)) return;
  writeFileSync(path, `#!/usr/bin/env sh\n. "$(dirname -- "$0")/_/husky.sh"\n\n${script}\n`);
  execSync(`chmod +x ${path}`);
  console.log(`[setup-hooks] Added ${name}`);
}

function main() {
  ensureDir();
  addHook('post-merge', 'node scripts/ensure-deps-if-changed.ts');
  addHook('post-checkout', 'node scripts/ensure-deps-if-changed.ts');
  addHook('pre-commit', 'node scripts/protect-files.ts');
  console.log('[setup-hooks] Husky hooks initialized.');
}

main();
