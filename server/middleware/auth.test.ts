import type { NextFunction } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as config from '../config.js';
import type { GitOperations } from '../git.js';
import type { GitHubOperations } from '../github.js';
import type { PrototypeOperations } from '../prototype.js';
import {
	requireAuth,
	requireGit,
	requireGitHub,
	requirePrototype,
} from './auth.js';

// Mock the config module
vi.mock('../config.js', () => ({
	getToken: vi.fn(),
	getGitHubOps: vi.fn(),
	getGitOps: vi.fn(),
	getPrototypeOps: vi.fn(),
}));

describe('Auth Middleware', () => {
	// Using any for test mocks to avoid type conflicts between Express Request and Web API Request
	// The middleware only accesses res.status/res.json which our mocks provide
	// biome-ignore lint/suspicious/noExplicitAny: Test mocks - type assertions would require double cast due to Express/Web API Request conflict
	let mockReq: any;
	// biome-ignore lint/suspicious/noExplicitAny: Test mocks - type assertions would require double cast due to Express/Web API Request conflict
	let mockRes: any;
	let mockNext: NextFunction;

	beforeEach(() => {
		mockReq = {};
		mockRes = {
			status: vi.fn().mockReturnThis(),
			json: vi.fn().mockReturnThis(),
		};
		mockNext = vi.fn() as NextFunction;
		vi.clearAllMocks();
	});

	describe('requireAuth', () => {
		it('should call next when token exists', () => {
			vi.mocked(config.getToken).mockReturnValue('fake-token');

			requireAuth(mockReq, mockRes, mockNext);

			expect(mockNext).toHaveBeenCalled();
			expect(mockRes.status).not.toHaveBeenCalled();
		});

		it('should return 401 when token does not exist', () => {
			vi.mocked(config.getToken).mockReturnValue(null);

			requireAuth(mockReq, mockRes, mockNext);

			expect(mockRes.status).toHaveBeenCalledWith(401);
			expect(mockRes.json).toHaveBeenCalledWith({ error: 'Not configured' });
			expect(mockNext).not.toHaveBeenCalled();
		});
	});

	describe('requireGitHub', () => {
		it('should attach github to request and call next when available', () => {
			const mockGitHub: Partial<GitHubOperations> = { getUser: vi.fn() };
			vi.mocked(config.getGitHubOps).mockReturnValue(
				mockGitHub as GitHubOperations,
			);

			requireGitHub(mockReq, mockRes, mockNext);

			expect(mockReq.github).toBe(mockGitHub);
			expect(mockNext).toHaveBeenCalled();
			expect(mockRes.status).not.toHaveBeenCalled();
		});

		it('should return 401 when github ops not available', () => {
			vi.mocked(config.getGitHubOps).mockReturnValue(null);

			requireGitHub(mockReq, mockRes, mockNext);

			expect(mockRes.status).toHaveBeenCalledWith(401);
			expect(mockRes.json).toHaveBeenCalledWith({ error: 'Not configured' });
			expect(mockNext).not.toHaveBeenCalled();
		});
	});

	describe('requireGit', () => {
		it('should attach git to request and call next when available', () => {
			const mockGit: Partial<GitOperations> = { autoSaveWork: vi.fn() };
			vi.mocked(config.getGitOps).mockReturnValue(mockGit as GitOperations);

			requireGit(mockReq, mockRes, mockNext);

			expect(mockReq.git).toBe(mockGit);
			expect(mockNext).toHaveBeenCalled();
			expect(mockRes.status).not.toHaveBeenCalled();
		});

		it('should return 401 when git ops not available', () => {
			vi.mocked(config.getGitOps).mockReturnValue(null);

			requireGit(mockReq, mockRes, mockNext);

			expect(mockRes.status).toHaveBeenCalledWith(401);
			expect(mockRes.json).toHaveBeenCalledWith({ error: 'Not configured' });
			expect(mockNext).not.toHaveBeenCalled();
		});
	});

	describe('requirePrototype', () => {
		it('should attach both prototype and git to request when available', () => {
			const mockPrototype: Partial<PrototypeOperations> = {
				listPrototypes: vi.fn(),
			};
			const mockGit: Partial<GitOperations> = { autoSaveWork: vi.fn() };
			vi.mocked(config.getPrototypeOps).mockReturnValue(
				mockPrototype as PrototypeOperations,
			);
			vi.mocked(config.getGitOps).mockReturnValue(mockGit as GitOperations);

			requirePrototype(mockReq, mockRes, mockNext);

			expect(mockReq.prototype).toBe(mockPrototype);
			expect(mockReq.git).toBe(mockGit);
			expect(mockNext).toHaveBeenCalled();
			expect(mockRes.status).not.toHaveBeenCalled();
		});

		it('should return 401 when prototype ops not available', () => {
			vi.mocked(config.getPrototypeOps).mockReturnValue(null);
			vi.mocked(config.getGitOps).mockReturnValue({} as GitOperations);

			requirePrototype(mockReq, mockRes, mockNext);

			expect(mockRes.status).toHaveBeenCalledWith(401);
			expect(mockNext).not.toHaveBeenCalled();
		});

		it('should return 401 when git ops not available', () => {
			vi.mocked(config.getPrototypeOps).mockReturnValue(
				{} as PrototypeOperations,
			);
			vi.mocked(config.getGitOps).mockReturnValue(null);

			requirePrototype(mockReq, mockRes, mockNext);

			expect(mockRes.status).toHaveBeenCalledWith(401);
			expect(mockNext).not.toHaveBeenCalled();
		});
	});
});
