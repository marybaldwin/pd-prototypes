/**
 * Format a date string as relative time (e.g. "5m ago") for recent dates,
 * or as ISO date (YYYY-MM-DD) for older dates
 */
export function formatTimeAgo(dateStr: string): string {
	const date = new Date(dateStr);
	const now = new Date();
	const diffMs = now.getTime() - date.getTime();
	const diffMins = Math.floor(diffMs / 60000);
	const diffHours = Math.floor(diffMs / 3600000);
	const diffDays = Math.floor(diffMs / 86400000);

	if (diffMins < 1) return 'just now';
	if (diffMins < 60) return `${diffMins}m ago`;
	if (diffHours < 24) return `${diffHours}h ago`;
	if (diffDays < 7) return `${diffDays}d ago`;

	// Format as ISO date (YYYY-MM-DD)
	const year = date.getUTCFullYear();
	const month = String(date.getUTCMonth() + 1).padStart(2, '0');
	const day = String(date.getUTCDate()).padStart(2, '0');

	return `${year}-${month}-${day}`;
}

/**
 * Check if the current branch represents a detached HEAD state
 */
export function isDetachedHead(currentBranch: string): boolean {
	// Detached HEAD state is reported as 'unknown' by the backend,
	// or might be empty/null
	return !currentBranch || currentBranch === 'unknown';
}
