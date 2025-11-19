import type {
	Request as ExpressRequest,
	NextFunction,
	Response,
} from 'express';
import {
	getGitHubOps,
	getGitOps,
	getPrototypeOps,
	getToken,
} from '../config.js';
import type { AuthenticatedRequest } from '../types.js';

/**
 * Middleware to ensure user is configured (has token)
 */
export function requireAuth(
	_req: Partial<ExpressRequest>,
	res: Response,
	next: NextFunction,
): void {
	const token = getToken();
	if (!token) {
		res.status(401).json({ error: 'Not configured' });
		return;
	}
	next();
}

/**
 * Middleware to ensure GitHub operations are available
 */
export function requireGitHub(
	req: AuthenticatedRequest,
	res: Response,
	next: NextFunction,
): void {
	const github = getGitHubOps();
	if (!github) {
		res.status(401).json({ error: 'Not configured' });
		return;
	}
	// Attach to request for later use
	req.github = github;
	next();
}

/**
 * Middleware to ensure Git operations are available
 */
export function requireGit(
	req: AuthenticatedRequest,
	res: Response,
	next: NextFunction,
): void {
	const git = getGitOps();
	if (!git) {
		res.status(401).json({ error: 'Not configured' });
		return;
	}
	// Attach to request for later use
	req.git = git;
	next();
}

/**
 * Middleware to ensure Prototype operations are available
 */
export function requirePrototype(
	req: AuthenticatedRequest,
	res: Response,
	next: NextFunction,
): void {
	const prototype = getPrototypeOps();
	const git = getGitOps();

	if (!prototype || !git) {
		res.status(401).json({ error: 'Not configured' });
		return;
	}
	// Attach to request for later use
	req.prototype = prototype;
	req.git = git;
	next();
}

/**
 * Combined middleware for operations requiring both Git and GitHub
 */
export function requireGitAndGitHub(
	req: AuthenticatedRequest,
	res: Response,
	next: NextFunction,
): void {
	const github = getGitHubOps();
	const git = getGitOps();

	if (!github || !git) {
		res.status(401).json({ error: 'Not configured' });
		return;
	}

	req.github = github;
	req.git = git;
	next();
}
