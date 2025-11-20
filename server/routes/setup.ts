import fs from 'node:fs/promises';
import { Router } from 'express';
import {
	envPath,
	getGitHubOps,
	getRepoInfoValue,
	getToken,
	setToken,
	setUsername,
} from '../config.js';
import { GitHubOperations } from '../github.js';
import { asyncHandler } from '../middleware/error-handler.js';

const router = Router();

/**
 * Get setup status
 */
router.get(
	'/status',
	asyncHandler(async (_req, res) => {
		const token = getToken();

		if (!token) {
			res.json({ configured: false });
			return;
		}

		const github = getGitHubOps();
		if (!github) {
			res.json({ configured: false });
			return;
		}

		const user = await github.getUser();
		setUsername(user.username);

		res.json({
			configured: true,
			username: user.username,
		});
	}),
);

/**
 * Validate token
 */
router.post(
	'/validate-token',
	asyncHandler(async (req, res) => {
		const { token } = req.body;

		if (!token) {
			res.status(400).json({ valid: false, error: 'Token is required' });
			return;
		}

		const repoInfo = getRepoInfoValue();
		if (!repoInfo) {
			res
				.status(400)
				.json({ valid: false, error: 'Repository info not available' });
			return;
		}

		const validation = await GitHubOperations.validateToken(token);

		if (!validation.valid) {
			res.json(validation);
			return;
		}

		// Also check repo access
		const github = new GitHubOperations({
			token,
			owner: repoInfo.owner,
			repo: repoInfo.repo,
		});

		const hasAccess = await github.checkRepoAccess();
		if (!hasAccess) {
			res.json({
				valid: false,
				error: 'Token does not have access to this repository',
			});
			return;
		}

		res.json({
			valid: true,
			username: validation.username,
		});
	}),
);

/**
 * Save token
 */
router.post(
	'/save-token',
	asyncHandler(async (req, res) => {
		const { token } = req.body;

		if (!token) {
			res.status(400).json({ success: false, error: 'Token is required' });
			return;
		}

		// Read existing .env.local (if it exists) to preserve other variables
		let existingEnvContent = '';
		try {
			existingEnvContent = await fs.readFile(envPath, 'utf-8');
		} catch {
			// File doesn't exist yet, that's fine
		}

		// Parse lines and update/add GITHUB_TOKEN while preserving comments and formatting
		const lines = existingEnvContent.split('\n');
		let tokenUpdated = false;

		const newLines = lines.map((line) => {
			// Check if this line sets GITHUB_TOKEN
			const match = line.match(/^\s*GITHUB_TOKEN\s*=/);
			if (match) {
				tokenUpdated = true;
				return `GITHUB_TOKEN=${token}`;
			}
			return line;
		});

		// If GITHUB_TOKEN wasn't found, add it at the end
		if (!tokenUpdated) {
			// Remove trailing empty lines, add token, then add final newline
			while (
				newLines.length > 0 &&
				newLines[newLines.length - 1].trim() === ''
			) {
				newLines.pop();
			}
			newLines.push(`GITHUB_TOKEN=${token}`);
		}

		const newEnvContent = `${newLines.join('\n')}\n`;
		await fs.writeFile(envPath, newEnvContent, { mode: 0o600 });

		setToken(token);

		// Get username
		const github = getGitHubOps();
		if (github) {
			const user = await github.getUser();
			setUsername(user.username);
		}

		res.json({ success: true });
	}),
);

export default router;
