import { execSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, '..');

interface PrototypeConfig {
	name: string;
	description?: string;
	tags?: string[];
	skin?: string;
}

interface ForkLineage {
	immediate: string;
	original: string;
	chain: string[];
}

interface PrototypeMetadata {
	name: string;
	description?: string;
	tags: string[];
	skin?: string;
	author?: string;
	createdAt?: string;
	buildTime: string;
	branch?: string;
	forkedFrom?: ForkLineage;
}

function run(cmd: string): string {
	return execSync(cmd, { encoding: 'utf-8', cwd: projectRoot }).trim();
}

// Get branch info
function getBranchInfo(): { branch: string; username?: string; name: string } {
	// CI can set these directly
	if (process.env.PROTOTYPE_NAME) {
		return {
			branch: process.env.GITHUB_HEAD_REF ?? process.env.GITHUB_REF_NAME ?? 'unknown',
			name: process.env.PROTOTYPE_NAME,
			username: process.env.USERNAME,
		};
	}

	try {
		const branch = run('git rev-parse --abbrev-ref HEAD');

		if (['main', 'master', 'develop'].includes(branch)) {
			return { branch, name: 'template' };
		}

		// Prototype branch pattern: p/{username}/{prototype-name}
		const match = branch.match(/^p\/([^/]+)\/(.+)$/);
		if (match) {
			return { branch, username: match[1], name: match[2] };
		}

		return { branch, name: branch };
	} catch {
		return { branch: 'unknown', name: 'template' };
	}
}

// Get first commit date on this branch (createdAt)
function getCreatedAt(branch: string): string | undefined {
	try {
		// Get the date of the first commit unique to this branch (not on main)
		const date = run(`git log main..${branch} --reverse --format=%aI | head -1`);
		return date || undefined;
	} catch {
		return undefined;
	}
}

// Read user-editable config
function readPrototypeConfig(): PrototypeConfig | null {
	const configPath = join(projectRoot, 'prototype.json');
	if (!existsSync(configPath)) return null;

	try {
		return JSON.parse(readFileSync(configPath, 'utf-8'));
	} catch {
		return null;
	}
}

// Read fork lineage
function readForkLineage(): ForkLineage | undefined {
	const lineagePath = join(projectRoot, '.fork-lineage.json');
	if (!existsSync(lineagePath)) return undefined;

	try {
		return JSON.parse(readFileSync(lineagePath, 'utf-8'));
	} catch {
		return undefined;
	}
}

// Main
const branchInfo = getBranchInfo();
const config = readPrototypeConfig();
const forkLineage = readForkLineage();

const metadata: PrototypeMetadata = {
	// User-editable fields from prototype.json (or defaults from branch)
	name: config?.name ?? branchInfo.name,
	description: config?.description || undefined,
	tags: config?.tags ?? [],
	skin: config?.skin || undefined,

	// System fields (regenerated from git, not user-editable)
	author: branchInfo.username,
	createdAt: getCreatedAt(branchInfo.branch),
	buildTime: new Date().toISOString(),
	branch: branchInfo.branch,
	forkedFrom: forkLineage,
};

const outputPath = join(projectRoot, 'public', 'metadata.json');
writeFileSync(outputPath, `${JSON.stringify(metadata, null, 2)}\n`);

console.log(
	`✓ Generated metadata: ${metadata.name}${metadata.author ? ` (${metadata.author})` : ''}`,
);
