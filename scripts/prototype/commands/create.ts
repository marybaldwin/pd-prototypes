import { writeFileSync } from 'node:fs';
import { ensureAuth, getUsername } from '../utils/auth.js';
import { getCurrentBranch, run, runPassthrough, stashSave } from '../utils/git.js';
import { fail, heading, info, success } from '../utils/ui.js';

export function cmdCreate(positional: string[], _flags: Record<string, string | boolean>): void {
	const name = positional[0];
	if (!name) fail('Missing prototype name.\n   Usage: npx prototype create <name>');

	// Validate name first (before auth, so validation works without gh)
	if (!/^[a-z0-9][a-z0-9-]*$/.test(name)) {
		fail('Invalid name. Use lowercase letters, numbers, and hyphens.\n   Example: my-dashboard');
	}

	ensureAuth();
	const username = getUsername();
	const branch = `p/${username}/${name}`;

	// Check if branch already exists (local or remote)
	try {
		run(`git rev-parse --verify ${branch}`);
		fail(`Prototype "${name}" already exists.\n   Switch to it: npx prototype switch ${name}`);
	} catch {
		// Not local — good
	}
	try {
		run(`git rev-parse --verify origin/${branch}`);
		fail(
			`Prototype "${name}" already exists on remote.\n   Switch to it: npx prototype switch ${name}`,
		);
	} catch {
		// Not remote — good
	}

	heading(`Creating prototype: ${name}`);

	// Save any current work (branch-aware, includes untracked files)
	const currentBranch = getCurrentBranch();
	if (currentBranch !== 'main') {
		if (stashSave(currentBranch)) {
			info('Stashed current changes');
		}
	}

	// Create branch from main
	info('Checking out main...');
	runPassthrough('git checkout main');
	runPassthrough('git pull origin main');

	info(`Creating branch: ${branch}`);
	runPassthrough(`git checkout -b ${branch}`);

	// Create prototype.json
	const prototypeConfig = {
		name,
		description: '',
		tags: [],
	};

	writeFileSync('prototype.json', `${JSON.stringify(prototypeConfig, null, 2)}\n`);
	info('Created prototype.json');

	success(`💻 Prototype "${name}" created on branch ${branch}\n   Run: npm run dev`);
}
