import pc from 'picocolors';

export function fail(message: string): never {
	console.error(`\n${pc.red('✘')} ${message}\n`);
	process.exit(1);
}

export function info(message: string): void {
	console.log(`  ${pc.dim(message)}`);
}

export function success(message: string): void {
	console.log(`\n${pc.green('✔')} ${message}\n`);
}

export function heading(message: string): void {
	console.log(`\n${pc.bold(message)}`);
	console.log(pc.dim('─'.repeat(50)));
}

export function relativeTime(unixSeconds: number): string {
	const now = Math.floor(Date.now() / 1000);
	const diff = now - unixSeconds;

	if (diff < 60) return 'just now';
	if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
	if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
	if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
	if (diff < 2592000) return `${Math.floor(diff / 604800)}w ago`;
	if (diff < 31536000) return `${Math.floor(diff / 2592000)}mo ago`;
	return `${Math.floor(diff / 31536000)}y ago`;
}
