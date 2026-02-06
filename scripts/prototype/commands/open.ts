import { ensureAuth } from '../utils/auth.js';
import { getCurrentBranch, parsePrototypeBranch, run } from '../utils/git.js';
import { fail, info } from '../utils/ui.js';

export function cmdOpen(): void {
	const branch = getCurrentBranch();
	const parsed = parsePrototypeBranch(branch);

	if (!parsed) {
		fail('Not on a prototype branch.\n   Create one: npx prototype create <name>');
	}

	ensureAuth();

	try {
		const repoName = run('gh repo view --json name --jq .name');
		const repoOwner = run('gh repo view --json owner --jq .owner.login');
		const previewUrl = `https://${repoOwner}.github.io/${repoName}/${parsed.username}/${parsed.name}/`;

		info(`Opening: ${previewUrl}`);

		// Cross-platform open
		try {
			run(`open "${previewUrl}"`);
		} catch {
			try {
				run(`xdg-open "${previewUrl}"`);
			} catch {
				info(`Could not open browser. Visit:\n   ${previewUrl}`);
			}
		}
	} catch {
		fail('Could not determine preview URL.\n   Make sure the prototype is published first.');
	}
}
