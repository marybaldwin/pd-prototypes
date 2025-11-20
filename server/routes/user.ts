import { Router } from 'express';
import { requireGitHub } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/error-handler.js';
import type { AuthenticatedRequest } from '../types.js';

const router = Router();

/**
 * Get user info
 */
router.get(
	'/',
	requireGitHub,
	asyncHandler(async (req: AuthenticatedRequest, res) => {
		// biome-ignore lint/style/noNonNullAssertion: requireGitHub middleware guarantees this exists
		const github = req.github!;
		const user = await github.getUser();
		res.json(user);
	}),
);

export default router;
