#!/usr/bin/env npx tsx
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

// ─── Thin shell wrapper ───────────────────────────────────────────────────────

function run(cmd: string): string {
	return execSync(cmd, { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'] }).trim();
}

function runPassthrough(cmd: string): void {
	execSync(cmd, { encoding: 'utf-8', stdio: 'inherit' });
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fail(message: string): never {
	console.error(`\n❌ ${message}\n`);
	process.exit(1);
}

function info(message: string): void {
	console.log(`  ${message}`);
}

function success(message: string): void {
	console.log(`\n✅ ${message}\n`);
}

function heading(message: string): void {
	console.log(`\n${message}`);
	console.log('─'.repeat(50));
}

// ─── Auth & Identity ──────────────────────────────────────────────────────────

function ensureAuth(): void {
	try {
		run('gh auth status');
	} catch {
		fail('Not authenticated with GitHub.\n   Run: gh auth login');
	}
}

function getUsername(): string {
	try {
		return run('gh api user --jq .login');
	} catch {
		fail('Could not determine GitHub username.\n   Run: gh auth login');
	}
}

// ─── Branch helpers ───────────────────────────────────────────────────────────

function getCurrentBranch(): string {
	return run('git rev-parse --abbrev-ref HEAD');
}

function isPrototypeBranch(branch?: string): boolean {
	const b = branch ?? getCurrentBranch();
	return b.startsWith('p/');
}

function parsePrototypeBranch(branch: string): { username: string; name: string } | null {
	const match = branch.match(/^p\/([^/]+)\/(.+)$/);
	if (!match) return null;
	return { username: match[1], name: match[2] };
}

// ─── Args parsing ─────────────────────────────────────────────────────────────

interface ParsedArgs {
	command: string;
	positional: string[];
	flags: Record<string, string | boolean>;
}

function parseArgs(argv: string[]): ParsedArgs {
	const args = argv.slice(2); // skip node + script path
	const positional: string[] = [];
	const flags: Record<string, string | boolean> = {};
	let command = 'help';

	for (let i = 0; i < args.length; i++) {
		const arg = args[i];
		if (arg.startsWith('--')) {
			const key = arg.slice(2);
			const next = args[i + 1];
			if (next && !next.startsWith('--')) {
				flags[key] = next;
				i++;
			} else {
				flags[key] = true;
			}
		} else if (command === 'help' && positional.length === 0) {
			// First non-flag arg is the command
			command = arg;
		} else {
			positional.push(arg);
		}
	}

	return { command, positional, flags };
}

// ─── Commands ─────────────────────────────────────────────────────────────────

function cmdHelp(): void {
	console.log(`
  prototype – CLI for managing Grafana prototypes

  Usage:
    npx prototype <command> [options]

  Commands:
    create <name>          Create a new prototype branch
    list [options]         List prototypes
    switch <name>          Switch to a prototype (stashes current work)
    status                 Show current prototype status
    publish [options]      Push and create/update PR
    delete <name>          Delete a prototype
    fork <user/name>       Fork an existing prototype
    update                 Pull latest kit from main
    open                   Open preview URL in browser

  Options:
    --help                 Show this help message

  Examples:
    npx prototype create my-dashboard
    npx prototype list --all
    npx prototype publish --tags "dashboard,nav" --description "New sidebar"
    npx prototype fork alice/dashboard
`);
}

function cmdCreate(positional: string[], _flags: Record<string, string | boolean>): void {
	const name = positional[0];
	if (!name) fail('Missing prototype name.\n   Usage: npx prototype create <name>');

	// Validate name first (before auth, so validation works without gh)
	if (!/^[a-z0-9][a-z0-9-]*$/.test(name)) {
		fail('Invalid name. Use lowercase letters, numbers, and hyphens.\n   Example: my-dashboard');
	}

	ensureAuth();
	const username = getUsername();
	const branch = `p/${username}/${name}`;

	// Check if branch already exists
	try {
		run(`git rev-parse --verify ${branch}`);
		fail(`Prototype "${name}" already exists.\n   Switch to it: npx prototype switch ${name}`);
	} catch {
		// Branch doesn't exist - good
	}

	heading(`Creating prototype: ${name}`);

	// Save any current work
	const currentBranch = getCurrentBranch();
	if (currentBranch !== 'main') {
		try {
			run('git stash');
			info('Stashed current changes');
		} catch {
			// Nothing to stash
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

	success(`Prototype "${name}" created on branch ${branch}\n   Run: npm run dev`);
}

function cmdList(flags: Record<string, string | boolean>): void {
	ensureAuth();

	const showAll = flags.all === true;
	const filterUser = typeof flags.user === 'string' ? flags.user : null;
	const filterKeyword = typeof flags.filter === 'string' ? flags.filter : null;
	const username = showAll ? null : (filterUser ?? getUsername());

	heading('Prototypes');

	// Get all prototype branches (remote)
	let branches: string[];
	try {
		const raw = run('git branch -r --list "origin/p/*"');
		branches = raw
			.split('\n')
			.map((b) => b.trim().replace('origin/', ''))
			.filter(Boolean);
	} catch {
		branches = [];
	}

	// Also include local-only prototype branches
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

	// Filter
	let filtered = branches;

	if (username) {
		filtered = filtered.filter((b) => b.startsWith(`p/${username}/`));
	}

	if (filterKeyword) {
		const kw = filterKeyword.toLowerCase();
		filtered = filtered.filter((b) => b.toLowerCase().includes(kw));
	}

	if (filtered.length === 0) {
		info('No prototypes found.');
		if (!showAll && !filterUser) {
			info(`Try: npx prototype list --all`);
		}
		console.log('');
		return;
	}

	// Determine published vs local status
	let remoteBranches: Set<string>;
	try {
		const raw = run('git branch -r --list "origin/p/*"');
		remoteBranches = new Set(
			raw
				.split('\n')
				.map((b) => b.trim().replace('origin/', ''))
				.filter(Boolean),
		);
	} catch {
		remoteBranches = new Set();
	}

	// Display
	const currentBranch = getCurrentBranch();
	for (const branch of filtered.sort()) {
		const parsed = parsePrototypeBranch(branch);
		if (!parsed) continue;

		const status = remoteBranches.has(branch) ? '●  published' : '○  local';
		const current = branch === currentBranch ? ' ← current' : '';
		const display = showAll ? `${parsed.username}/${parsed.name}` : parsed.name;

		info(`${status}  ${display}${current}`);
	}

	console.log('');
}

function cmdSwitch(positional: string[]): void {
	let target = positional[0];
	if (!target) fail('Missing prototype name.\n   Usage: npx prototype switch <name>');

	// If just a name (no /), prefix with current user
	if (!target.includes('/')) {
		ensureAuth();
		const username = getUsername();
		target = `p/${username}/${target}`;
	} else if (!target.startsWith('p/')) {
		target = `p/${target}`;
	}

	heading(`Switching to: ${target}`);

	// Stash current work
	try {
		const status = run('git status --porcelain');
		if (status) {
			info('Stashing current changes...');
			run('git stash');
		}
	} catch {
		// Nothing to stash
	}

	try {
		runPassthrough(`git checkout ${target}`);
	} catch {
		fail(`Prototype branch "${target}" not found.\n   Check: npx prototype list --all`);
	}

	// Pop stash for this branch if one exists
	try {
		run('git stash pop');
		info('Restored stashed changes');
	} catch {
		// No stash for this branch
	}

	success(`Switched to ${target}\n   Run: npm run dev`);
}

function cmdStatus(): void {
	const branch = getCurrentBranch();
	const parsed = parsePrototypeBranch(branch);

	heading('Prototype Status');

	if (!parsed) {
		info(`Branch: ${branch} (not a prototype branch)`);
		info(`\nCreate one: npx prototype create <name>`);
		console.log('');
		return;
	}

	info(`Name:     ${parsed.name}`);
	info(`Author:   ${parsed.username}`);
	info(`Branch:   ${branch}`);

	// Check for prototype.json
	if (existsSync('prototype.json')) {
		try {
			const config = JSON.parse(readFileSync('prototype.json', 'utf-8'));
			if (config.description) info(`Desc:     ${config.description}`);
			if (config.tags?.length) info(`Tags:     ${config.tags.join(', ')}`);
		} catch {
			// Invalid prototype.json
		}
	}

	// Local changes
	console.log('');
	const status = run('git status --porcelain');
	if (status) {
		const lines = status.split('\n').filter(Boolean);
		info(`Changes:  ${lines.length} file(s) modified`);
	} else {
		info('Changes:  Clean');
	}

	// Unpushed commits
	try {
		const unpushed = run(`git log origin/${branch}..HEAD --oneline`);
		if (unpushed) {
			const count = unpushed.split('\n').filter(Boolean).length;
			info(`Unpushed: ${count} commit(s)`);
		} else {
			info('Unpushed: Up to date');
		}
	} catch {
		info('Unpushed: Not pushed yet (local only)');
	}

	// PR / deployment info
	console.log('');
	try {
		ensureAuth();
		const prInfo = run(
			`gh pr view ${branch} --json number,url,state,statusCheckRollup --jq '{number: .number, url: .url, state: .state}'`,
		);
		const pr = JSON.parse(prInfo);
		info(`PR:       #${pr.number} (${pr.state})`);
		info(`URL:      ${pr.url}`);

		// Try to get deployment URL
		try {
			const repoName = run('gh repo view --json name --jq .name');
			const repoOwner = run('gh repo view --json owner --jq .owner.login');
			const previewUrl = `https://${repoOwner}.github.io/${repoName}/${parsed.username}/${parsed.name}/`;
			info(`Preview:  ${previewUrl}`);
		} catch {
			// Can't determine preview URL
		}
	} catch {
		info('PR:       Not published');
		info('          Run: npx prototype publish');
	}

	// Kit update check
	console.log('');
	try {
		const behind = run('git rev-list HEAD..origin/main --count');
		const behindCount = parseInt(behind, 10);
		if (behindCount > 0) {
			info(`Kit:      ${behindCount} update(s) available`);
			info('          Run: npx prototype update');
		} else {
			info('Kit:      Up to date');
		}
	} catch {
		info('Kit:      Could not check');
	}

	console.log('');
}

function cmdPublish(flags: Record<string, string | boolean>): void {
	const branch = getCurrentBranch();
	if (!isPrototypeBranch(branch)) {
		fail('Not on a prototype branch.\n   Create one: npx prototype create <name>');
	}

	ensureAuth();
	const parsed = parsePrototypeBranch(branch);
	if (!parsed) fail('Could not parse branch name.');

	heading(`Publishing: ${parsed.name}`);

	// Format code before publishing
	info('Formatting code...');
	try {
		runPassthrough('npx biome format --write src/prototype/');
	} catch {
		// Format issues shouldn't block publishing
		info('(formatting had warnings - continuing)');
	}

	// Update prototype.json from flags if provided
	if (existsSync('prototype.json')) {
		try {
			const config = JSON.parse(readFileSync('prototype.json', 'utf-8'));
			let changed = false;

			if (typeof flags.description === 'string') {
				config.description = flags.description;
				changed = true;
			}

			if (typeof flags.tags === 'string') {
				config.tags = flags.tags.split(',').map((t: string) => t.trim());
				changed = true;
			}

			if (changed) {
				writeFileSync('prototype.json', `${JSON.stringify(config, null, 2)}\n`);
				info('Updated prototype.json');
			}
		} catch {
			// Invalid prototype.json
		}
	}

	// Stage and commit any changes
	const status = run('git status --porcelain');
	if (status) {
		info('Committing changes...');
		runPassthrough('git add -A');
		try {
			runPassthrough('git commit -m "Update prototype"');
		} catch {
			// Nothing to commit after formatting
		}
	}

	// Push
	info('Pushing...');
	try {
		runPassthrough(`git push -u origin ${branch}`);
	} catch {
		fail('Push failed. Check your network connection and try again.');
	}

	// Create or update PR
	info('Creating/updating PR...');
	try {
		// Check if PR already exists
		run(`gh pr view ${branch} --json number`);
		info('PR already exists - updated with push');
	} catch {
		// Create new PR
		const title = parsed.name.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

		// Build label list
		const labels = ['prototype'];
		if (existsSync('prototype.json')) {
			try {
				const config = JSON.parse(readFileSync('prototype.json', 'utf-8'));
				if (config.tags?.length) {
					labels.push(...config.tags);
				}
			} catch {
				// Skip tags
			}
		}

		const labelArg = labels.join(',');
		try {
			runPassthrough(`gh pr create --title "${title}" --fill --label "${labelArg}"`);
		} catch {
			// Labels might not exist, try without
			runPassthrough(`gh pr create --title "${title}" --fill`);
		}
	}

	// Show preview URL
	try {
		const repoName = run('gh repo view --json name --jq .name');
		const repoOwner = run('gh repo view --json owner --jq .owner.login');
		const previewUrl = `https://${repoOwner}.github.io/${repoName}/${parsed.username}/${parsed.name}/`;
		success(`Published! Preview will be at:\n   ${previewUrl}\n   (deploy may take a few minutes)`);
	} catch {
		success('Published!');
	}
}

function cmdDelete(positional: string[]): void {
	let target = positional[0];
	if (!target) fail('Missing prototype name.\n   Usage: npx prototype delete <name>');

	ensureAuth();
	const username = getUsername();

	// Resolve full branch name
	if (!target.includes('/')) {
		target = `p/${username}/${target}`;
	} else if (!target.startsWith('p/')) {
		target = `p/${target}`;
	}

	// Ownership check: only allow deleting your own prototypes
	const parsed = parsePrototypeBranch(target);
	if (parsed && parsed.username !== username) {
		fail(`Cannot delete another user's prototype.\n   "${target}" belongs to ${parsed.username}.`);
	}

	const currentBranch = getCurrentBranch();
	if (currentBranch === target) {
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

	success(`Deleted prototype: ${target}`);
}

function cmdFork(positional: string[], _flags: Record<string, string | boolean>): void {
	const source = positional[0];
	const newName = positional[1];
	if (!source)
		fail('Missing source prototype.\n   Usage: npx prototype fork <user/name> [new-name]');

	ensureAuth();
	const username = getUsername();

	// Parse source
	let sourceBranch: string;
	if (source.startsWith('p/')) {
		sourceBranch = source;
	} else {
		sourceBranch = `p/${source}`;
	}

	// Verify source exists
	try {
		run(`git rev-parse --verify origin/${sourceBranch}`);
	} catch {
		fail(`Source prototype "${source}" not found.\n   Check: npx prototype list --all`);
	}

	const sourceParsed = parsePrototypeBranch(sourceBranch);
	if (!sourceParsed) fail('Could not parse source branch name.');

	const forkName = newName ?? sourceParsed.name;
	const forkBranch = `p/${username}/${forkName}`;

	// Check if fork already exists
	try {
		run(`git rev-parse --verify ${forkBranch}`);
		fail(
			`Prototype "${forkName}" already exists.\n   Use a different name: npx prototype fork ${source} my-version`,
		);
	} catch {
		// Good - doesn't exist
	}

	heading(`Forking: ${source} → ${username}/${forkName}`);

	// Create branch from source
	info(`Branching from ${sourceBranch}...`);
	runPassthrough(`git fetch origin ${sourceBranch}`);
	runPassthrough(`git checkout -b ${forkBranch} origin/${sourceBranch}`);

	// Set up fork lineage in prototype.json
	let forkedFrom: { immediate: string; original: string; chain: string[] } | undefined;

	if (existsSync('prototype.json')) {
		try {
			const sourceConfig = JSON.parse(readFileSync('prototype.json', 'utf-8'));

			// Build lineage
			const immediateSource = `${sourceParsed.username}/${sourceParsed.name}`;
			const original = sourceConfig.forkedFrom?.original ?? immediateSource;
			const chain = [...(sourceConfig.forkedFrom?.chain ?? []), immediateSource];

			forkedFrom = { immediate: immediateSource, original, chain };

			// Update prototype.json for the fork
			const forkConfig = {
				name: forkName,
				description: sourceConfig.description ?? '',
				tags: sourceConfig.tags ?? [],
			};
			writeFileSync('prototype.json', `${JSON.stringify(forkConfig, null, 2)}\n`);
		} catch {
			// Source doesn't have valid prototype.json
		}
	}

	// Create prototype.json if it doesn't exist (legacy prototypes)
	if (!existsSync('prototype.json')) {
		const forkConfig = {
			name: forkName,
			description: '',
			tags: [],
		};
		writeFileSync('prototype.json', `${JSON.stringify(forkConfig, null, 2)}\n`);
	}

	// Store forkedFrom in a .fork-lineage.json (read by generate-metadata.ts)
	if (forkedFrom) {
		writeFileSync('.fork-lineage.json', `${JSON.stringify(forkedFrom, null, 2)}\n`);
		info('Recorded fork lineage');
	}

	// Commit the changes
	runPassthrough('git add prototype.json .fork-lineage.json');
	try {
		runPassthrough(`git commit -m "Fork from ${sourceParsed.username}/${sourceParsed.name}"`);
	} catch {
		// Nothing to commit
	}

	success(`Forked "${source}" as "${forkName}"\n   Branch: ${forkBranch}\n   Run: npm run dev`);
}

function cmdUpdate(): void {
	const branch = getCurrentBranch();
	if (!isPrototypeBranch(branch)) {
		fail('Not on a prototype branch.\n   Create one: npx prototype create <name>');
	}

	heading('Updating from main');

	// Fetch latest
	info('Fetching latest...');
	runPassthrough('git fetch origin main');

	// Merge main into current branch
	info('Merging main...');
	try {
		runPassthrough('git merge origin/main --no-edit');
		success('Updated! Kit is now current.');
	} catch {
		console.log('');
		info('⚠️  Merge conflicts detected.');
		info('   Resolve conflicts, then: git add . && git merge --continue');
		info('   Or abort: git merge --abort');
		console.log('');
		process.exit(1);
	}
}

function cmdOpen(): void {
	const branch = getCurrentBranch();
	const parsed = parsePrototypeBranch(branch);

	if (!parsed) {
		fail('Not on a prototype branch.\n   Create one: npx prototype create <name>');
	}

	ensureAuth();

	try {
		const repoName = run('gh repo view --json name --jq .name');
		const repoOwner = run('gh repo view --json owner --jq .owner.login');
		const previewUrl = `https://${repoOwner}.github.io/${repoName}/${parsed.username}/${parsed.name}/`;

		info(`Opening: ${previewUrl}`);

		// Cross-platform open
		try {
			run(`open "${previewUrl}"`);
		} catch {
			try {
				run(`xdg-open "${previewUrl}"`);
			} catch {
				info(`Could not open browser. Visit:\n   ${previewUrl}`);
			}
		}
	} catch {
		fail('Could not determine preview URL.\n   Make sure the prototype is published first.');
	}
}

// ─── Main ─────────────────────────────────────────────────────────────────────

const { command, positional, flags } = parseArgs(process.argv);

if (flags.help || command === 'help') {
	cmdHelp();
	process.exit(0);
}

switch (command) {
	case 'create':
		cmdCreate(positional, flags);
		break;
	case 'list':
	case 'ls':
		cmdList(flags);
		break;
	case 'switch':
		cmdSwitch(positional);
		break;
	case 'status':
		cmdStatus();
		break;
	case 'publish':
		cmdPublish(flags);
		break;
	case 'delete':
	case 'rm':
		cmdDelete(positional);
		break;
	case 'fork':
		cmdFork(positional, flags);
		break;
	case 'update':
		cmdUpdate();
		break;
	case 'open':
		cmdOpen();
		break;
	default:
		console.error(`\nUnknown command: ${command}`);
		cmdHelp();
		process.exit(1);
}
