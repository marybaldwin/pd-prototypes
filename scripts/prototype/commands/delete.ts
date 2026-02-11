import { existsSync, unlinkSync } from 'node:fs';
import { confirm, isCancel } from '@clack/prompts';
import { ensureAuth, getUsername } from '../utils/auth.js';
import { getCurrentBranch, parsePrototypeBranch, run, runPassthrough } from '../utils/git.js';
import { fail, heading, info, success } from '../utils/ui.js';

/** Files created by `prototype create` that should be cleaned up on delete. */
const PROTOTYPE_FILES = ['prototype.json', '.fork-lineage.json'];

export async function cmdDelete(
	positional: string[],
	flags: Record<string, string | boolean>,
): Promise<void> {
	let target = positional[0];
	if (!target) fail('Missing prototype name.\n   Usage: npx prototype delete <name>');

	// Resolve full branch name
	if (target.includes('/') && !target.startsWith('p/')) {
		target = `p/${target}`;
	}

	ensureAuth();
	const username = getUsername();

	// Simple name without / — prefix with current user
	if (!target.includes('/')) {
		target = `p/${username}/${target}`;
	}

	// Ownership check: only allow deleting your own prototypes
	const parsed = parsePrototypeBranch(target);
	if (parsed && parsed.username !== username) {
		fail(`Cannot delete another user's prototype.\n   "${target}" belongs to ${parsed.username}.`);
	}

	// Confirmation (skip with --force for scripting/AI use)
	if (!flags.force) {
		const displayName = parsed ? parsed.name : target;
		const confirmed = await confirm({
			message: `Delete "${displayName}"? This will close the PR and remove the branch.`,
		});

		if (isCancel(confirmed) || !confirmed) {
			info('Cancelled.');
			process.exit(0);
		}
	}

	const wasOnDeletedBranch = getCurrentBranch() === target;
	if (wasOnDeletedBranch) {
		info('Switching to main first...');
		runPassthrough('git checkout main');
	}

	heading(`Deleting: ${target}`);

	// Close PR if exists
	try {
		run(`gh pr close ${target}`);
		info('Closed PR');
	} catch {
		// No PR to close
	}

	// Delete remote branch
	try {
		run(`git push origin --delete ${target}`);
		info('Deleted remote branch');
	} catch {
		info('No remote branch to delete');
	}

	// Delete local branch
	try {
		run(`git branch -D ${target}`);
		info('Deleted local branch');
	} catch {
		info('No local branch to delete');
	}

	// Clean up leftover prototype files if we were on the deleted branch
	if (wasOnDeletedBranch) {
		for (const file of PROTOTYPE_FILES) {
			if (existsSync(file)) {
				try {
					unlinkSync(file);
					info(`Removed ${file}`);
				} catch {
					// Best-effort cleanup
				}
			}
		}
	}

	success(`Deleted prototype: ${target}`);
}
