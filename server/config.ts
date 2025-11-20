import path from 'node:path';
import { fileURLToPath } from 'node:url';
import simpleGit from 'simple-git';
import { GitOperations, getRepoInfo } from './git.js';
import { GitHubOperations } from './github.js';
import { PrototypeOperations } from './prototype.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const envPath = path.join(__dirname, '..', '.env.local');
export const repoRoot = path.resolve(__dirname, '..');

// Shared state (loaded from environment on startup)
export let currentToken: string | null = null;
export let currentUsername: string | null = null;
export let repoInfo: { owner: string; repo: string } | null = null;

/**
 * Set the current token
 */
export function setToken(token: string | null): void {
	currentToken = token;
}

/**
 * Set the current username
 */
export function setUsername(username: string | null): void {
	currentUsername = username;
}

/**
 * Set the repository info
 */
export function setRepoInfo(
	info: { owner: string; repo: string } | null,
): void {
	repoInfo = info;
}

/**
 * Get current token
 */
export function getToken(): string | null {
	return currentToken;
}

/**
 * Get current username
 */
export function getUsername(): string | null {
	return currentUsername;
}

/**
 * Get repository info
 */
export function getRepoInfoValue(): { owner: string; repo: string } | null {
	return repoInfo;
}

/**
 * Initialize repository info
 */
export async function initRepoInfo(): Promise<void> {
	repoInfo = await getRepoInfo();
	if (repoInfo) {
		console.log(`Repository: ${repoInfo.owner}/${repoInfo.repo}`);
	} else {
		console.warn('Could not detect repository info from git remote');
	}
}

/**
 * Initialize username from token
 */
export async function initUsername(): Promise<void> {
	if (currentToken && repoInfo) {
		try {
			const github = getGitHubOps();
			if (github) {
				const user = await github.getUser();
				currentUsername = user.username;
			}
		} catch (error) {
			console.error('Failed to load GitHub user:', error);
		}
	}
}

/**
 * Helper to get GitHub operations instance
 */
export function getGitHubOps(): GitHubOperations | null {
	if (!currentToken || !repoInfo) return null;
	return new GitHubOperations({
		token: currentToken,
		owner: repoInfo.owner,
		repo: repoInfo.repo,
	});
}

/**
 * Helper to get Git operations instance
 */
export function getGitOps(): GitOperations | null {
	if (!currentToken || !currentUsername || !repoInfo) return null;
	return new GitOperations({
		token: currentToken,
		username: currentUsername,
		repoOwner: repoInfo.owner,
		repoName: repoInfo.repo,
	});
}

/**
 * Helper to get Prototype operations instance
 */
export function getPrototypeOps(): PrototypeOperations | null {
	const gitOps = getGitOps();
	const githubOps = getGitHubOps();

	if (!gitOps || !githubOps || !currentUsername || !repoInfo) return null;

	const git = simpleGit(repoRoot);

	return new PrototypeOperations(
		git,
		gitOps,
		githubOps,
		currentUsername,
		repoInfo.owner,
		repoInfo.repo,
	);
}
