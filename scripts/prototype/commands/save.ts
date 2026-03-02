import {
	getCurrentBranch,
	isPrototypeBranch,
	parsePrototypeBranch,
	run,
	runPassthrough,
} from '../utils/git.js';
import { fail, heading, info, success } from '../utils/ui.js';

export function cmdSave(flags: Record<string, string | boolean>): void {
	const branch = getCurrentBranch();
	if (!isPrototypeBranch(branch)) {
		fail('Not on a prototype branch.\n   Create one: npx prototype create <name>');
	}

	const parsed = parsePrototypeBranch(branch);
	if (!parsed) fail('Could not parse branch name.');

	heading(`Saving: ${parsed.name}`);

	// Format code before committing
	info('Formatting code...');
	try {
		runPassthrough('npx biome format --write src/prototype/');
	} catch {
		info('(formatting had warnings - continuing)');
	}

	// Stage only allowed paths for prototype branches
	const allowedPaths = [
		'src/prototype/',
		'public/custom-icons/',
		'package.json',
		'package-lock.json',
		'prototype.json',
	];
	for (const p of allowedPaths) {
		try {
			run(`git add ${p}`);
		} catch {
			// Path might not exist or have no changes
		}
	}

	const staged = run('git diff --cached --name-only');
	if (!staged) {
		info('Nothing to save — no changes detected.');
		console.log('');
		return;
	}

	const message = typeof flags.message === 'string' ? flags.message : 'Checkpoint';

	info('Committing...');
	try {
		runPassthrough(`git commit -m "${message}"`);
	} catch {
		fail('Commit failed. Check git status and try again.');
	}

	success(`Saved locally.\n   Run npx prototype publish when ready to share.`);
}
