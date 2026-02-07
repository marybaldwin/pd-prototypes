import { execSync } from 'node:child_process';

/** Run a command and return trimmed stdout. */
export function run(cmd: string): string {
	return execSync(cmd, { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'] }).trim();
}

/** Run a command with inherited stdio (visible to user). */
export function runPassthrough(cmd: string): void {
	execSync(cmd, { encoding: 'utf-8', stdio: 'inherit' });
}

export function getCurrentBranch(): string {
	return run('git rev-parse --abbrev-ref HEAD');
}

export function isPrototypeBranch(branch?: string): boolean {
	const b = branch ?? getCurrentBranch();
	return b.startsWith('p/');
}

export function parsePrototypeBranch(branch: string): { username: string; name: string } | null {
	const match = branch.match(/^p\/([^/]+)\/(.+)$/);
	if (!match) return null;
	return { username: match[1], name: match[2] };
}

/** Get all prototype branches (remote + local-only). */
export function getPrototypeBranches(): string[] {
	let branches: string[] = [];

	try {
		const raw = run('git branch -r --list "origin/p/*"');
		branches = raw
			.split('\n')
			.map((b) => b.trim().replace('origin/', ''))
			.filter(Boolean);
	} catch {
		// no remote branches
	}

	try {
		const localRaw = run('git branch --list "p/*"');
		const localBranches = localRaw
			.split('\n')
			.map((b) => b.trim().replace('* ', ''))
			.filter(Boolean);

		for (const lb of localBranches) {
			if (!branches.includes(lb)) {
				branches.push(lb);
			}
		}
	} catch {
		// no local branches
	}

	return branches;
}

/** Stash current work with a branch-specific message (includes untracked files). */
export function stashSave(branch: string): boolean {
	const status = run('git status --porcelain');
	if (!status) return false;

	try {
		run(`git stash push -u -m "prototype:${branch}"`);
		return true;
	} catch {
		return false;
	}
}

/** Restore a branch-specific stash if one exists. */
export function stashRestore(branch: string): boolean {
	try {
		const stashList = run('git stash list');
		const lines = stashList.split('\n');
		for (const line of lines) {
			if (line.includes(`prototype:${branch}`)) {
				const match = line.match(/^(stash@\{\d+\})/);
				if (match) {
					run(`git stash pop ${match[1]}`);
					return true;
				}
			}
		}
	} catch {
		// No stashes or pop failed
	}
	return false;
}

/** Get git author name and email for the latest commit on a branch. */
export function getBranchAuthor(branch: string): { name: string; email: string } | null {
	try {
		const raw = run(`git log -1 --format=%an%n%ae ${branch}`);
		const [name, email] = raw.split('\n');
		if (name && email) return { name, email };
		return null;
	} catch {
		return null;
	}
}

/** Get set of remote prototype branches. */
export function getRemoteBranches(): Set<string> {
	try {
		const raw = run('git branch -r --list "origin/p/*"');
		return new Set(
			raw
				.split('\n')
				.map((b) => b.trim().replace('origin/', ''))
				.filter(Boolean),
		);
	} catch {
		return new Set();
	}
}
