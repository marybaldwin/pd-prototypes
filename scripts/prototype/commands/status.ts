import { existsSync, readFileSync } from 'node:fs';
import pc from 'picocolors';
import { ensureAuth } from '../utils/auth.js';
import { getCurrentBranch, parsePrototypeBranch, run } from '../utils/git.js';
import { heading } from '../utils/ui.js';

function field(label: string, value: string): void {
	console.log(`  ${pc.dim(label.padEnd(12))}${value}`);
}

export function cmdStatus(): void {
	const branch = getCurrentBranch();
	const parsed = parsePrototypeBranch(branch);

	heading('Prototype Status');

	if (!parsed) {
		field('Branch', `${branch} ${pc.dim('(not a prototype branch)')}`);
		console.log(`\n  ${pc.dim('Create one:')} npx prototype create ${pc.cyan('<name>')}`);
		console.log('');
		return;
	}

	field('Name', pc.bold(parsed.name));
	field('Author', parsed.username);
	field('Branch', pc.dim(branch));

	// Check for prototype.json
	if (existsSync('prototype.json')) {
		try {
			const config = JSON.parse(readFileSync('prototype.json', 'utf-8'));
			if (config.skin && config.skin !== 'default') field('Skin', pc.cyan(config.skin));
			if (config.description) field('Desc', config.description);
			if (config.tags?.length) field('Tags', config.tags.join(pc.dim(', ')));
		} catch {
			// Invalid prototype.json
		}
	}

	// Fork lineage and created date
	console.log('');
	if (existsSync('.fork-lineage.json')) {
		try {
			const lineage = JSON.parse(readFileSync('.fork-lineage.json', 'utf-8'));
			if (lineage.immediate) {
				field('🔀 Fork of', pc.cyan(lineage.immediate));
				if (lineage.original && lineage.original !== lineage.immediate) {
					field('🏠 Origin', pc.cyan(lineage.original));
				}
			}
		} catch {
			// Invalid lineage file
		}
	}

	// Created date
	try {
		const date = run(`git log main..${branch} --reverse --format=%aI | head -1`);
		if (date) {
			field('🕐 Created', pc.dim(date.split('T')[0]));
		}
	} catch {
		// Can't determine
	}

	// Local changes
	console.log('');
	const status = run('git status --porcelain');
	if (status) {
		const lines = status.split('\n').filter(Boolean);
		field('Changes', pc.yellow(`${lines.length} file(s) modified`));
	} else {
		field('Changes', pc.green('Clean'));
	}

	// Unpushed commits
	try {
		const unpushed = run(`git log origin/${branch}..HEAD --oneline`);
		if (unpushed) {
			const count = unpushed.split('\n').filter(Boolean).length;
			field('Unpushed', pc.yellow(`${count} commit(s)`));
		} else {
			field('Unpushed', pc.green('Up to date'));
		}
	} catch {
		field('Unpushed', pc.dim('Not pushed yet (local only)'));
	}

	// PR / deployment info
	console.log('');
	try {
		ensureAuth();
		const prInfo = run(
			`gh pr view ${branch} --json number,url,state,statusCheckRollup --jq '{number: .number, url: .url, state: .state}'`,
		);
		const pr = JSON.parse(prInfo);
		let stateColor = pc.dim;
		if (pr.state === 'OPEN') stateColor = pc.green;
		else if (pr.state === 'MERGED') stateColor = pc.magenta;
		field('Status', `🌐 ${stateColor('published')}`);
		field('PR', `${stateColor(pr.state)} ${pc.dim('·')} ${pc.cyan(pr.url)}`);

		// Try to get deployment URL
		try {
			const repoName = run('gh repo view --json name --jq .name');
			const repoOwner = run('gh repo view --json owner --jq .owner.login');
			const previewUrl = `https://${repoOwner}.github.io/${repoName}/${parsed.username}/${parsed.name}/`;
			field('Preview', pc.cyan(previewUrl));
		} catch {
			// Can't determine preview URL
		}
	} catch {
		field('Status', `💻 ${pc.dim('local only')}`);
		console.log(`  ${' '.repeat(12)}${pc.dim('Run:')} npx prototype publish`);
	}

	// Kit update check
	console.log('');
	try {
		const behind = run('git rev-list HEAD..origin/main --count');
		const behindCount = Number.parseInt(behind, 10);
		if (behindCount > 0) {
			field('Kit', pc.yellow(`${behindCount} update(s) available`));
			console.log(`  ${' '.repeat(12)}${pc.dim('Run:')} npx prototype update`);
		} else {
			field('Kit', pc.green('Up to date'));
		}
	} catch {
		field('Kit', pc.dim('Could not check'));
	}

	console.log('');
}
