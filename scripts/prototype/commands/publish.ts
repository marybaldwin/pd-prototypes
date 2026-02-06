import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { ensureAuth } from '../utils/auth.js';
import {
	getCurrentBranch,
	isPrototypeBranch,
	parsePrototypeBranch,
	run,
	runPassthrough,
} from '../utils/git.js';
import { fail, heading, info, success } from '../utils/ui.js';

export function cmdPublish(flags: Record<string, string | boolean>): void {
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

	// Ensure prototype.json exists
	if (!existsSync('prototype.json')) {
		const config = {
			name: parsed.name,
			description: '',
			tags: [],
		};
		writeFileSync('prototype.json', `${JSON.stringify(config, null, 2)}\n`);
		info('Created prototype.json');
	}

	// Update prototype.json from flags if provided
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
		// Invalid prototype.json - continue anyway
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

	const status = run('git status --porcelain');
	const staged = run('git diff --cached --name-only');
	if (staged) {
		info('Committing changes...');
		try {
			runPassthrough('git commit -m "Update prototype"');
		} catch {
			// Nothing to commit after formatting
		}
	} else if (!status) {
		// Nothing staged and nothing modified
	}

	// Check if there's anything new to push
	let hasUnpushed = true;
	try {
		const unpushed = run(`git log origin/${branch}..HEAD --oneline`);
		hasUnpushed = unpushed.length > 0;
	} catch {
		// Remote branch doesn't exist yet — first push
		hasUnpushed = true;
	}

	if (!hasUnpushed && !status) {
		info('Nothing new to publish — already up to date.');
		console.log('');
		return;
	}

	// Push
	info('Pushing...');
	try {
		runPassthrough(`git push -u origin ${branch}`);
	} catch {
		// Check if branch has diverged
		try {
			const behind = run(`git rev-list HEAD..origin/${branch} --count`);
			if (Number.parseInt(behind, 10) > 0) {
				fail(
					'Branch has diverged from remote.\n   Run: npx prototype update\n   Then try publishing again.',
				);
			}
		} catch {
			// Can't determine — give generic error
		}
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
		try {
			const config = JSON.parse(readFileSync('prototype.json', 'utf-8'));
			if (config.tags?.length) {
				labels.push(...config.tags);
			}
		} catch {
			// Skip tags
		}

		const labelArg = labels.join(',');
		try {
			runPassthrough(`gh pr create --title "${title}" --fill --label "${labelArg}"`);
		} catch {
			// Labels might not exist, try without
			try {
				runPassthrough(`gh pr create --title "${title}" --fill`);
			} catch {
				// Push succeeded but PR creation failed
				info('Pushed successfully, but PR creation failed.');
				info('Run again or create the PR manually: gh pr create');
				console.log('');
				return;
			}
		}
	}

	// Show preview URL
	try {
		const repoName = run('gh repo view --json name --jq .name');
		const repoOwner = run('gh repo view --json owner --jq .owner.login');
		const previewUrl = `https://${repoOwner}.github.io/${repoName}/${parsed.username}/${parsed.name}/`;
		success(`🌐 Published!\n   ${previewUrl}\n   (deploy may take a few minutes)`);
	} catch {
		success('🌐 Published!');
	}
}
