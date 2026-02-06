import { run } from './git.js';
import { fail } from './ui.js';

export function ensureAuth(): void {
	try {
		run('gh auth status');
	} catch {
		fail('Not authenticated with GitHub.\n   Run: gh auth login');
	}
}

export function getUsername(): string {
	try {
		return run('gh api user --jq .login');
	} catch {
		fail('Could not determine GitHub username.\n   Run: gh auth login');
	}
}
