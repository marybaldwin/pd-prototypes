import pc from 'picocolors';
import { ensureAuth, getUsername } from '../utils/auth.js';
import {
	getBranchAuthor,
	getCurrentBranch,
	getPrototypeBranches,
	getRemoteBranches,
	parsePrototypeBranch,
	run,
} from '../utils/git.js';
import { info, relativeTime } from '../utils/ui.js';

/** Check if a branch matches a user query (username, git author name, or email). */
function matchesUser(branch: string, query: string, remoteBranches: Set<string>): boolean {
	const lq = query.toLowerCase();
	const parsed = parsePrototypeBranch(branch);

	// Match against GitHub username in branch name
	if (parsed?.username.toLowerCase().includes(lq)) return true;

	// Match against git author name/email
	const refName = remoteBranches.has(branch) ? `origin/${branch}` : branch;
	const author = getBranchAuthor(refName);
	if (author) {
		if (author.name.toLowerCase().includes(lq)) return true;
		if (author.email.toLowerCase().includes(lq)) return true;
	}

	return false;
}

export function cmdList(flags: Record<string, string | boolean>): void {
	ensureAuth();

	const showAll = flags.all === true;
	const filterUser = typeof flags.user === 'string' ? flags.user : null;
	const filterKeyword = typeof flags.filter === 'string' ? flags.filter : null;

	console.log('');

	const branches = getPrototypeBranches();
	const remoteBranches = getRemoteBranches();

	// Filter
	let filtered = branches;

	if (!showAll && !filterUser) {
		// Default: show current user's prototypes (exact username match)
		const username = getUsername();
		filtered = filtered.filter((b) => b.startsWith(`p/${username}/`));
	} else if (filterUser) {
		// Fuzzy match against username, author name, or email
		filtered = filtered.filter((b) => matchesUser(b, filterUser, remoteBranches));
	}

	if (filterKeyword) {
		const kw = filterKeyword.toLowerCase();
		filtered = filtered.filter((b) => b.toLowerCase().includes(kw));
	}

	if (filtered.length === 0) {
		info('No prototypes found.');
		if (!showAll && !filterUser) {
			info('Try: npx prototype list --all');
		}
		console.log('');
		return;
	}

	// Build rows for table display
	const currentBranch = getCurrentBranch();
	const rows: Array<{
		display: string;
		status: string;
		updated: string;
		fork: string;
		skin: string;
		current: string;
	}> = [];

	for (const branch of filtered.sort()) {
		const parsed = parsePrototypeBranch(branch);
		if (!parsed) continue;

		// Get last activity date for this branch
		let updated = '';
		try {
			const refName = remoteBranches.has(branch) ? `origin/${branch}` : branch;
			// Prefer the latest commit that diverges from main
			let timestamp = '';
			try {
				timestamp = run(`git log main..${refName} -1 --format=%ct`);
			} catch {
				// No diverging commits
			}
			// If no diverging commits, use reflog (branch creation/checkout time)
			if (!timestamp) {
				try {
					timestamp = run(`git reflog show ${branch} -1 --format=%ct`);
				} catch {
					// No reflog (remote-only branch)
				}
			}
			// Final fallback: tip commit (may be inherited from main)
			if (!timestamp) {
				timestamp = run(`git log -1 --format=%ct ${refName}`);
			}
			if (timestamp) {
				updated = relativeTime(Number.parseInt(timestamp, 10));
			}
		} catch {
			// Can't determine
		}

		// Check if fork (look for .fork-lineage.json in branch)
		let isFork = false;
		try {
			const refName = remoteBranches.has(branch) ? `origin/${branch}` : branch;
			run(`git cat-file -e ${refName}:.fork-lineage.json`);
			isFork = true;
		} catch {
			// Not a fork
		}

		// Check skin from prototype.json
		let skin = '';
		try {
			const refName = remoteBranches.has(branch) ? `origin/${branch}` : branch;
			const configJson = run(`git show ${refName}:prototype.json`);
			const config = JSON.parse(configJson);
			if (config.skin && config.skin !== 'default') {
				skin = config.skin;
			}
		} catch {
			// No prototype.json or no skin
		}

		rows.push({
			display: showAll || filterUser ? `${parsed.username}/${parsed.name}` : parsed.name,
			status: remoteBranches.has(branch) ? '🌐 published' : '💻 local',
			updated,
			fork: isFork ? '🔀' : '',
			skin,
			current: branch === currentBranch ? '← current' : '',
		});
	}

	// Calculate column widths
	const nameWidth = Math.max(...rows.map((r) => r.display.length), 4);
	const statusWidth = Math.max(...rows.map((r) => r.status.length), 6);
	const updatedWidth = Math.max(...rows.map((r) => r.updated.length), 7);

	// Header
	console.log(
		`  ${pc.dim('Name'.padEnd(nameWidth))}  ${pc.dim('Status'.padEnd(statusWidth))}  ${pc.dim('Updated')}`,
	);
	console.log(
		`  ${pc.dim('─'.repeat(nameWidth))}  ${pc.dim('─'.repeat(statusWidth))}  ${pc.dim('─'.repeat(updatedWidth))}`,
	);

	// Rows
	for (const row of rows) {
		const suffix = [row.fork, row.skin ? pc.cyan(`[${row.skin}]`) : '', row.current]
			.filter(Boolean)
			.join(' ');
		const name = pc.bold(row.display);
		const padded = row.display.padEnd(nameWidth);
		const line = `  ${name}${' '.repeat(padded.length - row.display.length)}  ${row.status.padEnd(statusWidth)}  ${pc.dim(row.updated.padEnd(updatedWidth))}`;
		console.log(suffix ? `${line}  ${suffix}` : line.trimEnd());
	}

	console.log('');
}
