import type { Request } from 'express';
import type { GitOperations } from './git.js';
import type { GitHubOperations } from './github.js';
import type { PrototypeOperations } from './prototype.js';

/**
 * Extended Express Request with attached operations
 */
export interface AuthenticatedRequest extends Request {
	github?: GitHubOperations;
	git?: GitOperations;
	prototype?: PrototypeOperations;
}
