import { Router } from 'express';
import { getRepoInfoValue, getUsername } from '../config.js';
import { GitOperations } from '../git.js';
import {
	requireGit,
	requireGitAndGitHub,
	requireGitHub,
	requirePrototype,
} from '../middleware/auth.js';
import { asyncHandler } from '../middleware/error-handler.js';
import type { AuthenticatedRequest } from '../types.js';

const router = Router();

/**
 * Validate prototype name
 */
router.get(
	'/validate-prototype',
	requireGitHub,
	asyncHandler(async (req: AuthenticatedRequest, res) => {
		const { name } = req.query;

		if (!name || typeof name !== 'string') {
			res.status(400).json({ valid: false, error: 'Name is required' });
			return;
		}

		const username = getUsername();
		if (!username) {
			res.status(401).json({ valid: false, error: 'Not configured' });
			return;
		}

		// biome-ignore lint/style/noNonNullAssertion: requireGitHub/requireGitAndGitHub middleware guarantees this exists
		const github = req.github!;
		const branchName = GitOperations.createBranchName(username, name);
		const exists = await github.branchExists(branchName);

		res.json({
			valid: true,
			exists,
		});
	}),
);

/**
 * Share prototype
 */
router.post(
	'/share',
	requireGitAndGitHub,
	asyncHandler(async (req: AuthenticatedRequest, res) => {
		const { name } = req.body;

		if (!name) {
			res.status(400).json({ error: 'Prototype name is required' });
			return;
		}

		const username = getUsername();
		const repoInfo = getRepoInfoValue();

		if (!username || !repoInfo) {
			res.status(401).json({ error: 'Not configured' });
			return;
		}

		// biome-ignore lint/style/noNonNullAssertion: requireGitHub/requireGitAndGitHub middleware guarantees this exists
		const github = req.github!;
		// biome-ignore lint/style/noNonNullAssertion: requireGit/requireGitAndGitHub/requirePrototype middleware guarantees this exists
		const git = req.git!;

		// 1. Create/update prototype branch
		const { branchName, isUpdate: isActualUpdate } = await git.createPrototypeBranch(
			name,
			`Update ${name} prototype`,
		);

		// 2. Create or update PR
		const prInfo = await github.createOrUpdatePR(branchName, name, username);

		// 3. Add prototype label if new
		if (prInfo.isNew) {
			await github.addLabelToPR(prInfo.number, 'prototype');
		}

		// 4. Construct preview URL
		const previewUrl = `https://${repoInfo.owner}.github.io/${repoInfo.repo}/${username}/${name}/`;

		res.json({
			success: true,
			prUrl: prInfo.url,
			prNumber: prInfo.number,
			branchName,
			previewUrl,
			isUpdate: isActualUpdate,
		});
	}),
);

/**
 * Get deployment status
 */
router.get(
	'/deployment-status/:prNumber',
	requireGitAndGitHub,
	asyncHandler(async (req: AuthenticatedRequest, res) => {
		const prNumber = parseInt(req.params.prNumber, 10);

		if (Number.isNaN(prNumber)) {
			res.status(400).json({ error: 'Invalid PR number' });
			return;
		}

		// biome-ignore lint/style/noNonNullAssertion: requireGitHub/requireGitAndGitHub middleware guarantees this exists
		const github = req.github!;
		const status = await github.getPRWorkflowStatus(prNumber);
		res.json(status);
	}),
);

/**
 * List all prototypes
 */
router.get(
	'/prototypes',
	requirePrototype,
	asyncHandler(async (req: AuthenticatedRequest, res) => {
		// biome-ignore lint/style/noNonNullAssertion: requirePrototype middleware guarantees this exists
		const prototype = req.prototype!;
		// biome-ignore lint/style/noNonNullAssertion: requireGit/requireGitAndGitHub/requirePrototype middleware guarantees this exists
		const git = req.git!;

		const currentBranch = await git.getCurrentBranch();
		const prototypes = await prototype.listPrototypes(currentBranch);
		const status = await git.getStatus();

		res.json({
			prototypes,
			currentBranch,
			isOnMainBranch: currentBranch === 'main',
			hasUncommittedChanges: !status.isClean(),
		});
	}),
);

/**
 * Create new prototype
 */
router.post(
	'/prototype/create',
	requirePrototype,
	asyncHandler(async (req: AuthenticatedRequest, res) => {
		const { name, fromBranch, saveCurrentWork } = req.body;

		if (!name) {
			res.status(400).json({ error: 'Prototype name is required' });
			return;
		}

		// biome-ignore lint/style/noNonNullAssertion: requirePrototype middleware guarantees this exists
		const prototype = req.prototype!;
		const result = await prototype.createPrototype({
			name,
			fromBranch,
			saveCurrentWork,
		});

		res.json(result);
	}),
);

/**
 * Switch prototype
 */
router.post(
	'/prototype/switch',
	requirePrototype,
	asyncHandler(async (req: AuthenticatedRequest, res) => {
		const { targetBranch } = req.body;

		if (!targetBranch) {
			res.status(400).json({ error: 'Target branch is required' });
			return;
		}

		// biome-ignore lint/style/noNonNullAssertion: requirePrototype middleware guarantees this exists
		const prototype = req.prototype!;
		const result = await prototype.switchPrototype(targetBranch);
		res.json(result);
	}),
);

/**
 * Rename prototype
 */
router.post(
	'/prototype/rename',
	requirePrototype,
	asyncHandler(async (req: AuthenticatedRequest, res) => {
		const { oldName, newName } = req.body;

		if (!oldName || !newName) {
			res.status(400).json({ error: 'Old and new names are required' });
			return;
		}

		// biome-ignore lint/style/noNonNullAssertion: requirePrototype middleware guarantees this exists
		const prototype = req.prototype!;
		const result = await prototype.renamePrototype({ oldName, newName });
		res.json(result);
	}),
);

/**
 * Delete prototype
 */
router.delete(
	'/prototype/:name',
	requirePrototype,
	asyncHandler(async (req: AuthenticatedRequest, res) => {
		const { name } = req.params;
		const { deleteRemote } = req.query;

		if (!name) {
			res.status(400).json({ error: 'Prototype name is required' });
			return;
		}

		// biome-ignore lint/style/noNonNullAssertion: requirePrototype middleware guarantees this exists
		const prototype = req.prototype!;
		const result = await prototype.deletePrototype({
			name,
			deleteRemote: deleteRemote === 'true',
		});

		res.json(result);
	}),
);

/**
 * Auto-save current work
 */
router.post(
	'/prototype/auto-save',
	requireGit,
	asyncHandler(async (req: AuthenticatedRequest, res) => {
		// biome-ignore lint/style/noNonNullAssertion: requireGit/requireGitAndGitHub/requirePrototype middleware guarantees this exists
		const git = req.git!;
		const result = await git.autoSaveWork();

		res.json({
			success: true,
			commitHash: result.commitHash,
			wasAmended: result.wasAmended,
		});
	}),
);

/**
 * Convert WIP commit to real commit
 */
router.post(
	'/prototype/commit-wip',
	requirePrototype,
	asyncHandler(async (req: AuthenticatedRequest, res) => {
		const { message } = req.body;

		if (!message) {
			res.status(400).json({ error: 'Commit message is required' });
			return;
		}

		// biome-ignore lint/style/noNonNullAssertion: requirePrototype middleware guarantees this exists
		const prototype = req.prototype!;
		const result = await prototype.convertWipCommit(message);
		res.json(result);
	}),
);

export default router;
