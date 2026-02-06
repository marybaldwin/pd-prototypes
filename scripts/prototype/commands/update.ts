import { getCurrentBranch, isPrototypeBranch, run, runPassthrough } from '../utils/git.js';
import { fail, heading, info, success } from '../utils/ui.js';

export function cmdUpdate(flags: Record<string, string | boolean>): void {
	const branch = getCurrentBranch();
	if (!isPrototypeBranch(branch)) {
		fail('Not on a prototype branch.\n   Create one: npx prototype create <name>');
	}

	// Handle --abort to recover from merge conflicts
	if (flags.abort) {
		info('Aborting merge...');
		try {
			runPassthrough('git merge --abort');
			success('Merge aborted. Branch is back to its previous state.');
		} catch {
			fail('No merge in progress to abort.');
		}
		return;
	}

	// Check if a merge is already in progress
	try {
		run('git rev-parse --verify MERGE_HEAD');
		fail(
			'A merge is already in progress.\n   Resolve conflicts and run: git add . && git merge --continue\n   Or abort: npx prototype update --abort',
		);
	} catch {
		// No merge in progress — good
	}

	heading('Updating from main');

	// Fetch latest
	info('Fetching latest...');
	runPassthrough('git fetch origin main');

	// Check if already up to date
	try {
		const behind = run('git rev-list HEAD..origin/main --count');
		if (behind === '0') {
			success('Already up to date.');
			return;
		}
		info(`${behind} update(s) to merge...`);
	} catch {
		// Can't determine — proceed with merge
	}

	// Merge main into current branch
	info('Merging main...');
	try {
		runPassthrough('git merge origin/main --no-edit');
		success('Updated! Kit is now current.');
	} catch {
		console.log('');
		info('⚠️  Merge conflicts detected.');
		info('');
		info('   To resolve:');
		info('     1. Fix the conflicting files');
		info('     2. git add .');
		info('     3. git merge --continue');
		info('');
		info('   To abort:');
		info('     npx prototype update --abort');
		console.log('');
		process.exit(1);
	}
}
