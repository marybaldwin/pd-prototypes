import { isCancel, select } from '@clack/prompts';
import pc from 'picocolors';
import { ensureAuth, getUsername } from '../utils/auth.js';
import {
	getBranchAuthor,
	getCurrentBranch,
	getPrototypeBranches,
	getRemoteBranches,
	parsePrototypeBranch,
	run,
	runPassthrough,
	stashRestore,
	stashSave,
} from '../utils/git.js';
import { fail, heading, info, relativeTime, success } from '../utils/ui.js';

/** Check if a branch matches a user query (username, git author name, or email). */
function matchesUser(branch: string, query: string, remoteBranches: Set<string>): boolean {
	const lq = query.toLowerCase();
	const parsed = parsePrototypeBranch(branch);

	if (parsed?.username.toLowerCase().includes(lq)) return true;

	const refName = remoteBranches.has(branch) ? `origin/${branch}` : branch;
	const author = getBranchAuthor(refName);
	if (author) {
		if (author.name.toLowerCase().includes(lq)) return true;
		if (author.email.toLowerCase().includes(lq)) return true;
	}

	return false;
}

export async function cmdSwitch(
	positional: string[],
	flags: Record<string, string | boolean>,
): Promise<void> {
	let target = positional[0];

	// Interactive mode: show picker when no name provided
	if (target) {
		// If just a name (no /), prefix with current user
		if (!target.includes('/')) {
			ensureAuth();
			const username = getUsername();
			target = `p/${username}/${target}`;
		} else if (!target.startsWith('p/')) {
			target = `p/${target}`;
		}
	} else {
		ensureAuth();

		const showAll = flags.all === true;
		const filterUser = typeof flags.user === 'string' ? flags.user : null;
		const filterKeyword = typeof flags.filter === 'string' ? flags.filter : null;

		const branches = getPrototypeBranches();
		const currentBranch = getCurrentBranch();
		const remoteBranches = getRemoteBranches();

		// Apply same filters as list
		let filtered = branches;
		if (!showAll && !filterUser) {
			const username = getUsername();
			filtered = filtered.filter((b) => b.startsWith(`p/${username}/`));
		} else if (filterUser) {
			filtered = filtered.filter((b) => matchesUser(b, filterUser, remoteBranches));
		}
		if (filterKeyword) {
			const kw = filterKeyword.toLowerCase();
			filtered = filtered.filter((b) => b.toLowerCase().includes(kw));
		}

		const options = filtered
			.filter((b) => b !== currentBranch)
			.sort()
			.map((branch) => {
				const parsed = parsePrototypeBranch(branch);
				if (!parsed) return null;

				const status = remoteBranches.has(branch) ? '🌐' : '💻';
				let updated = '';
				try {
					const refName = remoteBranches.has(branch) ? `origin/${branch}` : branch;
					const timestamp = run(`git log -1 --format=%ct ${refName}`);
					updated = relativeTime(Number.parseInt(timestamp, 10));
				} catch {
					// Can't determine
				}

				const label = showAll || filterUser ? `${parsed.username}/${parsed.name}` : parsed.name;

				return {
					value: branch,
					label,
					hint: `${status} ${updated}`,
				};
			})
			.filter(Boolean) as Array<{ value: string; label: string; hint: string }>;

		if (options.length === 0) {
			fail('No prototypes found.\n   Create one: npx prototype create <name>');
		}

		const selected = await select({
			message: 'Select a prototype',
			options,
		});

		if (isCancel(selected)) {
			process.exit(0);
		}

		target = selected as string;
	}

	heading(`Switching to: ${target}`);

	// Warn if switching to another user's prototype
	ensureAuth();
	const currentUser = getUsername();
	const targetParsed = parsePrototypeBranch(target);
	if (targetParsed && targetParsed.username !== currentUser) {
		info(
			`${pc.yellow('⚠')}  This belongs to ${pc.bold(targetParsed.username)}. Changes won't be publishable.`,
		);
		info(
			`   To make your own copy: npx prototype fork ${targetParsed.username}/${targetParsed.name}`,
		);
		console.log('');
	}

	// Stash current work (branch-aware, includes untracked files)
	const currentBranchForStash = getCurrentBranch();
	if (stashSave(currentBranchForStash)) {
		info('Stashed current changes');
	}

	try {
		runPassthrough(`git checkout ${target}`);
	} catch {
		fail(`Prototype branch "${target}" not found.\n   Check: npx prototype list --all`);
	}

	// Restore stash for this branch if one exists
	if (stashRestore(target)) {
		info('Restored stashed changes');
	}

	success(`Switched to ${target}\n   Run: npm run dev`);
}
