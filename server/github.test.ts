import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GitHubOperations } from './github.js';

// Mock the Octokit module
const mockGetAuthenticated = vi.fn();

vi.mock('octokit', () => {
	return {
		Octokit: class MockOctokit {
			rest = {
				users: {
					getAuthenticated: mockGetAuthenticated,
				},
			};
		},
	};
});

describe('GitHubOperations', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	describe('validateToken (static)', () => {
		it('should return valid with username on successful authentication', async () => {
			mockGetAuthenticated.mockResolvedValue({
				data: { login: 'testuser' },
			});

			const result = await GitHubOperations.validateToken('fake-token');

			expect(result).toEqual({
				valid: true,
				username: 'testuser',
			});
			expect(mockGetAuthenticated).toHaveBeenCalledOnce();
		});

		it('should return invalid with error on authentication failure', async () => {
			mockGetAuthenticated.mockRejectedValue(new Error('Bad credentials'));

			const result = await GitHubOperations.validateToken('bad-token');

			expect(result).toEqual({
				valid: false,
				error: 'Bad credentials',
			});
		});

		it('should handle generic errors without message', async () => {
			mockGetAuthenticated.mockRejectedValue({});

			const result = await GitHubOperations.validateToken('bad-token');

			expect(result).toEqual({
				valid: false,
				error: 'Invalid token',
			});
		});
	});
});
