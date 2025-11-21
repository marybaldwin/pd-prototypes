import { describe, expect, it } from 'vitest';
import { GitOperations } from './git.js';

describe('GitOperations', () => {
	describe('createBranchName', () => {
		it('should create branch name with p/ prefix and slashes', () => {
			const result = GitOperations.createBranchName('john', 'my-feature');
			expect(result).toBe('p/john/my-feature');
		});

		it('should preserve hyphens in prototype name', () => {
			const result = GitOperations.createBranchName('alice', 'complex-feature-name');
			expect(result).toBe('p/alice/complex-feature-name');
		});

		it('should handle usernames with special characters', () => {
			const result = GitOperations.createBranchName('user-123', 'feature');
			expect(result).toBe('p/user-123/feature');
		});

		it('should handle prototype names with numbers', () => {
			const result = GitOperations.createBranchName('bob', 'feature-v2');
			expect(result).toBe('p/bob/feature-v2');
		});

		it('should handle empty prototype names', () => {
			const result = GitOperations.createBranchName('user', '');
			expect(result).toBe('p/user/');
		});

		it('should create consistent branch names for same inputs', () => {
			const result1 = GitOperations.createBranchName('matt', 'test-proto');
			const result2 = GitOperations.createBranchName('matt', 'test-proto');
			expect(result1).toBe(result2);
		});
	});
});
