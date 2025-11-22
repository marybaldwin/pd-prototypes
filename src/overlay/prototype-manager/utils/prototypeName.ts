/**
 * Utility functions for prototype name handling
 */

/**
 * Check if a branch name is a prototype branch.
 * Prototype branches follow the format: p/user/name
 *
 * @param branchName - Full git branch name
 * @returns True if the branch is a prototype branch
 *
 * @example
 * isPrototypeBranch('p/matt/feature-alpha')  // true
 * isPrototypeBranch('feature-branch')        // false
 * isPrototypeBranch('main')                  // false
 */
export function isPrototypeBranch(branchName: string): boolean {
	return branchName.startsWith('p/');
}

/**
 * Extract user-friendly prototype name from a git branch name.
 *
 * Handles standard prototype branch format:
 * - Standard format: "p/user/my-work" -> "my-work"
 * - Simple format: "feature-branch" -> "feature-branch"
 *
 * @param branchName - Full git branch name
 * @returns User-friendly prototype name (last segment after /)
 *
 * @example
 * getPrototypeName('p/matt/feature-alpha')  // 'feature-alpha'
 * getPrototypeName('feature-branch')        // 'feature-branch'
 */
export function getPrototypeName(branchName: string): string {
	// Extract last segment from slash-delimited format (p/user/name)
	if (branchName.includes('/')) {
		const parts = branchName.split('/');
		return parts[parts.length - 1];
	}

	// No slashes found, return as-is (e.g., simple branch names)
	return branchName;
}
