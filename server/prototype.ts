import type { SimpleGit } from 'simple-git';
import { GitOperations } from './git';
import type { GitHubOperations } from './github';

export enum PrototypeStatus {
	Local = 'local',
	Deployed = 'deployed',
	OutOfSync = 'out-of-sync',
}

export enum PRStatus {
	Open = 'open',
	Closed = 'closed',
}

export interface PrototypeInfo {
	// Identity
	name: string;
	branchName: string;
	username: string;

	// Status
	status: PrototypeStatus;
	hasWipCommit: boolean;
	isCurrent: boolean;
	hasChangesToPublish: boolean;

	// Timestamps
	lastModified: string;
	createdAt: string;

	// Deployment info (if deployed)
	prInfo?: {
		number: number;
		url: string;
		previewUrl: string;
		status: PRStatus;
	};
}

export interface CreatePrototypeOptions {
	name: string;
	fromBranch?: string;
	saveCurrentWork?: boolean;
}

export interface RenamePrototypeOptions {
	oldName: string;
	newName: string;
}

export interface DeletePrototypeOptions {
	name: string;
}

export class PrototypeOperations {
	constructor(
		private git: SimpleGit,
		private gitOps: GitOperations,
		private githubOps: GitHubOperations,
		private username: string,
		private repoOwner: string,
		private repoName: string,
	) {}

	/**
	 * List all prototype branches for the current user
	 */
	async listPrototypes(currentBranch?: string): Promise<PrototypeInfo[]> {
		const branches = await this.git.branch();
		const current = currentBranch || branches.current;

		// Get git status to check for changes to publish (only for current branch)
		const status = await this.git.status();
		const currentHasChanges = !status.isClean() || status.ahead > 0;

		// Filter branches matching p/{username}/* pattern and deduplicate
		// Keep track of both the clean name and the full git reference
		const seenBranches = new Set<string>();
		const prototypeBranches = branches.all
			.map((b) => {
				const isRemote = b.startsWith('remotes/origin/');
				const cleanBranch = b.replace('remotes/origin/', '');
				return {
					cleanName: cleanBranch,
					gitRef: isRemote ? `origin/${cleanBranch}` : cleanBranch,
				};
			})
			.filter(({ cleanName }) => {
				if (!cleanName.startsWith('p/')) return false;
				if (seenBranches.has(cleanName)) return false;

				// Parse p/{username}/{prototype-name}
				const match = cleanName.match(/^p\/([^/]+)\/(.+)$/);
				if (!match) return false;

				// Only show prototypes for the current user
				const username = match[1];
				if (username !== this.username) return false;

				seenBranches.add(cleanName);
				return true;
			});

		const prototypes = await Promise.all(
			prototypeBranches.map(async ({ cleanName, gitRef }) => {
				// Parse p/{username}/{prototype-name}
				const match = cleanName.match(/^p\/([^/]+)\/(.+)$/);
				if (!match) return null;

				const [_, username, name] = match;

				try {
					// Get last commit info using the correct git reference
					const log = await this.git.log(['-1', gitRef]);
					const lastCommit = log.latest;

					if (!lastCommit) return null;

					const dateStr = lastCommit.date;
					const commitMsg = lastCommit.message;
					const hasWip = commitMsg === '[WIP] Auto-save';

					// Check for PR
					const prInfo = await this.githubOps.findPRForBranch(cleanName);

					// Format preview URL if PR exists
					let prData:
						| {
								number: number;
								url: string;
								previewUrl: string;
								status: PRStatus;
						  }
						| undefined;
					if (prInfo) {
						prData = {
							number: prInfo.number,
							url: prInfo.url,
							previewUrl: `https://${this.repoOwner}.github.io/${this.repoName}/${username}/${name}/`,
							status: prInfo.state === 'open' ? PRStatus.Open : PRStatus.Closed,
						};
					}

					const isCurrent = cleanName === current;

					return {
						name,
						branchName: cleanName,
						username,
						status: prInfo ? PrototypeStatus.Deployed : PrototypeStatus.Local,
						hasWipCommit: hasWip,
						isCurrent,
						hasChangesToPublish: isCurrent ? currentHasChanges : false,
						lastModified: dateStr || new Date().toISOString(),
						createdAt: dateStr || new Date().toISOString(),
						prInfo: prData,
					} as PrototypeInfo;
				} catch (error) {
					console.error(`Error processing branch ${cleanName}:`, error);
					return null;
				}
			}),
		);

		// Filter out nulls and sort by last modified
		return prototypes
			.filter((p): p is PrototypeInfo => p !== null)
			.sort((a, b) => new Date(b.lastModified).getTime() - new Date(a.lastModified).getTime());
	}

	/**
	 * Create a new prototype branch
	 */
	async createPrototype(options: CreatePrototypeOptions): Promise<{
		success: boolean;
		branchName: string;
		hasWipCommit: boolean;
	}> {
		const { name, fromBranch = 'main', saveCurrentWork = false } = options;

		const branchName = GitOperations.createBranchName(this.username, name);

		// Check if branch already exists
		const exists = await this.gitOps.branchExists(branchName);
		if (exists) {
			throw new Error('Prototype already exists');
		}

		// Save current work if requested
		let hasWip = false;
		if (saveCurrentWork) {
			const status = await this.git.status();
			if (!status.isClean()) {
				await this.gitOps.autoSaveWork();
				hasWip = true;
			}
		}

		// Checkout from specified branch
		await this.git.checkout(fromBranch);
		await this.git.pull('origin', fromBranch).catch(() => {
			// Ignore pull errors (might not have remote)
		});

		// Create new branch
		await this.git.checkoutLocalBranch(branchName);

		return {
			success: true,
			branchName,
			hasWipCommit: hasWip,
		};
	}

	/**
	 * Switch to a different prototype branch
	 */
	async switchPrototype(targetBranch: string): Promise<{
		success: boolean;
		hasWipCommit: boolean;
		autoSaved: boolean;
	}> {
		// Auto-save current work
		const saveResult = await this.gitOps.autoSaveWork();
		const autoSaved = saveResult.wasAmended || saveResult.commitHash !== null;

		// Switch branch
		await this.git.checkout(targetBranch);

		// Check if target has WIP
		const log = await this.git.log(['-1', '--format=%s']);
		const hasWip = log.latest?.message === '[WIP] Auto-save';

		return {
			success: true,
			hasWipCommit: hasWip,
			autoSaved,
		};
	}

	/**
	 * Rename a prototype
	 */
	async renamePrototype(options: RenamePrototypeOptions): Promise<{
		success: boolean;
		newBranchName: string;
		isDeployed: boolean;
		warning?: string;
	}> {
		const { oldName, newName } = options;

		const oldBranch = GitOperations.createBranchName(this.username, oldName);
		const newBranch = GitOperations.createBranchName(this.username, newName);

		// Check if new name already exists
		const exists = await this.gitOps.branchExists(newBranch);
		if (exists) {
			throw new Error('Target name already exists');
		}

		// Check if deployed
		const prInfo = await this.githubOps.findPRForBranch(oldBranch);

		if (prInfo) {
			// Deployed: create new branch from current
			await this.git.checkout(oldBranch);
			await this.git.checkoutLocalBranch(newBranch);

			return {
				success: true,
				newBranchName: newBranch,
				isDeployed: true,
				warning: 'Old branch and PR remain. Consider deleting if no longer needed.',
			};
		}
		// Not deployed: simple rename
		await this.git.branch(['-m', oldBranch, newBranch]);

		return {
			success: true,
			newBranchName: newBranch,
			isDeployed: false,
		};
	}

	/**
	 * Delete a prototype
	 */
	async deletePrototype(options: DeletePrototypeOptions): Promise<{
		success: boolean;
		closedPR?: number;
		switchedToBranch: string;
	}> {
		const { name } = options;

		const branchName = GitOperations.createBranchName(this.username, name);

		// Check if prototype is published (has a PR)
		const prInfo = await this.githubOps.findPRForBranch(branchName);

		// Auto-save and switch to main
		await this.gitOps.autoSaveWork();
		await this.git.checkout('main');

		// Delete local branch
		await this.git.branch(['-D', branchName]);

		let closedPR: number | undefined;

		// For published prototypes, trigger GitHub Actions workflow for full cleanup
		// The workflow will: close PR, delete from gh-pages, delete remote branch, regenerate user index
		if (prInfo) {
			// Post "/delete" comment to trigger GitHub Actions cleanup workflow
			await this.githubOps.commentOnPR(prInfo.number, '/delete');
			closedPR = prInfo.number;
		}

		return {
			success: true,
			closedPR,
			switchedToBranch: 'main',
		};
	}

	/**
	 * Convert WIP commit to a real commit
	 */
	async convertWipCommit(message: string): Promise<{
		success: boolean;
		commitHash: string;
	}> {
		const log = await this.git.log(['-1', '--format=%s']);
		const lastMsg = log.latest?.message;

		if (lastMsg !== '[WIP] Auto-save') {
			throw new Error('No WIP commit to convert');
		}

		await this.git.commit(['--amend', '-m', message]);
		const hash = await this.git.revparse('HEAD');

		return {
			success: true,
			commitHash: hash,
		};
	}
}
