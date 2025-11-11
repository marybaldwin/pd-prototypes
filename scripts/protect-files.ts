import { execSync } from 'child_process';

const protectedPaths = [
  'src/overlay/',
  'server/',
  '.github/',
  'package.json',
  'vite.config.ts'
];

function getChangedFiles(): string[] {
  const diff = execSync('git diff --cached --name-only', { encoding: 'utf8' });
  return diff.split('\n').filter(Boolean);
}

function main() {
  const changed = getChangedFiles();
  const violations: string[] = [];

  for (const file of changed) {
    for (const pattern of protectedPaths) {
      if (file.startsWith(pattern)) {
        violations.push(file);
      }
    }
  }

  if (violations.length) {
    console.error('❌ Protected files modified:');
    for (const v of violations) console.error(' -', v);
    console.error('\nPlease do not edit template infrastructure files.');
    process.exit(1);
  } else {
    console.log('✅ No protected files modified.');
  }
}

main();
