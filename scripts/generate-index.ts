#!/usr/bin/env node

/**
 * Generates a central index.json aggregating metadata from all deployed prototypes.
 * Scans the gh-pages branch for prototype directories, reads each metadata.json,
 * and writes a single index.json to the output directory.
 *
 * Usage: tsx scripts/generate-index.ts <owner/repo> [output-dir]
 *
 * The output is deployed to the gh-pages root so it's accessible at:
 *   https://<owner>.github.io/<repo>/index.json
 */

import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const repository = process.argv[2];
const outputDir = process.argv[3] || 'dist-index';

if (!repository) {
	console.error('Usage: tsx scripts/generate-index.ts <owner/repo> [output-dir]');
	process.exit(1);
}

const [repoOwner, repoName] = repository.split('/');
if (!repoOwner || !repoName) {
	console.error('Invalid repository format. Expected: owner/repo');
	process.exit(1);
}

const baseUrl = `https://${repoOwner}.github.io/${repoName}`;

interface ForkLineage {
	immediate: string;
	original: string;
	chain: string[];
}

interface PrototypeMetadata {
	name: string;
	description?: string;
	tags: string[];
	author?: string;
	createdAt?: string;
	buildTime: string;
	branch?: string;
	forkedFrom?: ForkLineage;
}

interface IndexEntry {
	id: string;
	name: string;
	author: string;
	description?: string;
	tags: string[];
	previewUrl: string;
	forkedFrom?: {
		immediate: string;
		original: string;
	};
	updatedAt: string;
}

interface PrototypeIndex {
	generatedAt: string;
	baseUrl: string;
	prototypes: IndexEntry[];
}

function run(cmd: string): string {
	return execSync(cmd, { encoding: 'utf-8', stdio: 'pipe' }).trim();
}

/**
 * Fetch the gh-pages branch so we can inspect its tree.
 */
function fetchGhPages(): boolean {
	try {
		execSync('git fetch origin gh-pages:gh-pages 2>/dev/null || true', {
			stdio: 'pipe',
		});
		// Verify the branch actually exists
		run('git rev-parse --verify gh-pages');
		return true;
	} catch {
		return false;
	}
}

/**
 * List all user directories on gh-pages (top-level directories that aren't shared assets).
 */
function getUsers(): string[] {
	try {
		const output = run('git ls-tree -d --name-only gh-pages:');
		return output
			.split('\n')
			.filter(Boolean)
			.filter((name) => !['build', 'fonts', 'assets'].includes(name));
	} catch {
		return [];
	}
}

/**
 * List all prototype directories for a given user on gh-pages.
 */
function getPrototypeDirs(username: string): string[] {
	try {
		const output = run(`git ls-tree -d --name-only gh-pages:${username}/`);
		return output.split('\n').filter(Boolean);
	} catch {
		return [];
	}
}

/**
 * Read a prototype's metadata.json from the gh-pages branch.
 */
function readMetadata(username: string, prototype: string): PrototypeMetadata | null {
	try {
		const json = run(`git show gh-pages:${username}/${prototype}/metadata.json`);
		return JSON.parse(json);
	} catch {
		return null;
	}
}

function main() {
	console.log('Generating central prototype index...');

	if (!fetchGhPages()) {
		console.log('No gh-pages branch found. Writing empty index.');
		writeIndex({ generatedAt: new Date().toISOString(), baseUrl, prototypes: [] });
		return;
	}

	const users = getUsers();
	console.log(`Found ${users.length} user(s): ${users.join(', ')}`);

	const entries: IndexEntry[] = [];

	for (const username of users) {
		const prototypes = getPrototypeDirs(username);

		for (const prototype of prototypes) {
			const metadata = readMetadata(username, prototype);
			if (!metadata) {
				console.log(`  ⚠ ${username}/${prototype}: no metadata.json, skipping`);
				continue;
			}

			const entry: IndexEntry = {
				id: `${username}/${metadata.name || prototype}`,
				name: metadata.name || prototype,
				author: metadata.author || username,
				description: metadata.description || undefined,
				tags: metadata.tags || [],
				previewUrl: `${baseUrl}/${username}/${prototype}/`,
				updatedAt: metadata.buildTime,
			};

			if (metadata.forkedFrom) {
				entry.forkedFrom = {
					immediate: metadata.forkedFrom.immediate,
					original: metadata.forkedFrom.original,
				};
			}

			entries.push(entry);
		}
	}

	// Sort by most recently updated
	entries.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

	const index: PrototypeIndex = {
		generatedAt: new Date().toISOString(),
		baseUrl,
		prototypes: entries,
	};

	writeIndex(index);
	console.log(`✓ Generated index with ${entries.length} prototype(s)`);
}

function writeIndex(index: PrototypeIndex) {
	if (!existsSync(outputDir)) {
		mkdirSync(outputDir, { recursive: true });
	}

	const outputPath = join(outputDir, 'index.json');
	writeFileSync(outputPath, `${JSON.stringify(index, null, 2)}\n`);
	console.log(`  Output: ${outputPath}`);
}

main();
