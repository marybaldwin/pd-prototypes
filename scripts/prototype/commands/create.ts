import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ensureAuth, getUsername } from '../utils/auth.js';
import { getCurrentBranch, run, runPassthrough, stashSave } from '../utils/git.js';
import { fail, heading, info, success } from '../utils/ui.js';

const LOFI_TEMPLATE = `import { Box, Card, Button, Placeholder, Text } from '@/lofi';

/**
 * Lo-fi prototype — focus on layout and concepts, not visual polish.
 * Import components from '@/lofi' for wireframe-style building blocks.
 */
export function Prototype() {
\treturn (
\t\t<Box padding="lg" gap="lg">
\t\t\t<Text size="lg" bold>
\t\t\t\tMy Concept
\t\t\t</Text>
\t\t\t<Card title="Main Content">
\t\t\t\t<Placeholder label="Your idea goes here" height={300} />
\t\t\t</Card>
\t\t\t<Box direction="row" gap="sm" justify="end">
\t\t\t\t<Button>Cancel</Button>
\t\t\t\t<Button primary>Continue</Button>
\t\t\t</Box>
\t\t</Box>
\t);
}
`;

export function cmdCreate(positional: string[], flags: Record<string, string | boolean>): void {
	const name = positional[0];
	if (!name) fail('Missing prototype name.\n   Usage: npx prototype create <name>');
	const isLofi = flags.lofi === true;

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
	const prototypeConfig: Record<string, unknown> = {
		name,
		description: '',
		tags: [],
	};
	if (isLofi) {
		prototypeConfig.skin = 'lofi';
	}

	writeFileSync('prototype.json', `${JSON.stringify(prototypeConfig, null, 2)}\n`);
	info('Created prototype.json');

	// Scaffold lo-fi template if --lofi flag is set
	if (isLofi) {
		const templatePath = join('src', 'prototype', 'Prototype.tsx');
		if (existsSync(templatePath)) {
			writeFileSync(templatePath, LOFI_TEMPLATE);
			info('Scaffolded lo-fi Prototype.tsx template');
		}
	}

	const skinNote = isLofi ? ' (lo-fi skin)' : '';
	success(`💻 Prototype "${name}"${skinNote} created on branch ${branch}\n   Run: npm run dev`);
}
