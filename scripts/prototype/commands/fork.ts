import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { ensureAuth, getUsername } from '../utils/auth.js';
import { parsePrototypeBranch, run, runPassthrough } from '../utils/git.js';
import { fail, heading, info, success } from '../utils/ui.js';

export function cmdFork(positional: string[], _flags: Record<string, string | boolean>): void {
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

	success(`💻 Forked "${source}" as "${forkName}"\n   Branch: ${forkBranch}\n   Run: npm run dev`);
}
