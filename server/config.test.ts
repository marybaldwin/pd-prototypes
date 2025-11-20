import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
	getGitHubOps,
	getGitOps,
	getPrototypeOps,
	getRepoInfoValue,
	getToken,
	getUsername,
	setRepoInfo,
	setToken,
	setUsername,
} from './config.js';

describe('Config State Management', () => {
	// Store original values to restore after tests
	let originalToken: string | null;
	let originalUsername: string | null;
	let originalRepoInfo: { owner: string; repo: string } | null;

	beforeEach(() => {
		originalToken = getToken();
		originalUsername = getUsername();
		originalRepoInfo = getRepoInfoValue();
	});

	afterEach(() => {
		// Restore original state
		setToken(originalToken);
		setUsername(originalUsername);
		setRepoInfo(originalRepoInfo);
	});

	describe('Token Management', () => {
		it('should set and get token', () => {
			setToken('test-token-123');
			expect(getToken()).toBe('test-token-123');
		});

		it('should allow setting token to null', () => {
			setToken('test-token');
			setToken(null);
			expect(getToken()).toBeNull();
		});

		it('should overwrite existing token', () => {
			setToken('first-token');
			setToken('second-token');
			expect(getToken()).toBe('second-token');
		});
	});

	describe('Username Management', () => {
		it('should set and get username', () => {
			setUsername('testuser');
			expect(getUsername()).toBe('testuser');
		});

		it('should allow setting username to null', () => {
			setUsername('testuser');
			setUsername(null);
			expect(getUsername()).toBeNull();
		});

		it('should overwrite existing username', () => {
			setUsername('user1');
			setUsername('user2');
			expect(getUsername()).toBe('user2');
		});
	});

	describe('Repository Info Management', () => {
		it('should set and get repo info', () => {
			const repoInfo = { owner: 'testowner', repo: 'testrepo' };
			setRepoInfo(repoInfo);
			expect(getRepoInfoValue()).toEqual(repoInfo);
		});

		it('should allow setting repo info to null', () => {
			setRepoInfo({ owner: 'test', repo: 'test' });
			setRepoInfo(null);
			expect(getRepoInfoValue()).toBeNull();
		});

		it('should overwrite existing repo info', () => {
			setRepoInfo({ owner: 'owner1', repo: 'repo1' });
			setRepoInfo({ owner: 'owner2', repo: 'repo2' });
			expect(getRepoInfoValue()).toEqual({ owner: 'owner2', repo: 'repo2' });
		});
	});

	describe('Operations Factories', () => {
		describe('getGitHubOps', () => {
			it('should return null when token is not set', () => {
				setToken(null);
				setRepoInfo({ owner: 'test', repo: 'test' });
				expect(getGitHubOps()).toBeNull();
			});

			it('should return null when repo info is not set', () => {
				setToken('test-token');
				setRepoInfo(null);
				expect(getGitHubOps()).toBeNull();
			});

			it('should return GitHubOperations instance when both are set', () => {
				setToken('test-token');
				setRepoInfo({ owner: 'test', repo: 'test' });
				const ops = getGitHubOps();
				expect(ops).not.toBeNull();
				expect(ops).toHaveProperty('getUser');
			});
		});

		describe('getGitOps', () => {
			it('should return null when token is not set', () => {
				setToken(null);
				setUsername('testuser');
				setRepoInfo({ owner: 'test', repo: 'test' });
				expect(getGitOps()).toBeNull();
			});

			it('should return null when username is not set', () => {
				setToken('test-token');
				setUsername(null);
				setRepoInfo({ owner: 'test', repo: 'test' });
				expect(getGitOps()).toBeNull();
			});

			it('should return null when repo info is not set', () => {
				setToken('test-token');
				setUsername('testuser');
				setRepoInfo(null);
				expect(getGitOps()).toBeNull();
			});

			it('should return GitOperations instance when all are set', () => {
				setToken('test-token');
				setUsername('testuser');
				setRepoInfo({ owner: 'test', repo: 'test' });
				const ops = getGitOps();
				expect(ops).not.toBeNull();
				expect(ops).toHaveProperty('getStatus');
			});
		});

		describe('getPrototypeOps', () => {
			it('should return null when token is not set', () => {
				setToken(null);
				setUsername('testuser');
				setRepoInfo({ owner: 'test', repo: 'test' });
				expect(getPrototypeOps()).toBeNull();
			});

			it('should return null when username is not set', () => {
				setToken('test-token');
				setUsername(null);
				setRepoInfo({ owner: 'test', repo: 'test' });
				expect(getPrototypeOps()).toBeNull();
			});

			it('should return null when repo info is not set', () => {
				setToken('test-token');
				setUsername('testuser');
				setRepoInfo(null);
				expect(getPrototypeOps()).toBeNull();
			});

			it('should return PrototypeOperations instance when all are set', () => {
				setToken('test-token');
				setUsername('testuser');
				setRepoInfo({ owner: 'test', repo: 'test' });
				const ops = getPrototypeOps();
				expect(ops).not.toBeNull();
				expect(ops).toHaveProperty('listPrototypes');
			});
		});
	});
});
