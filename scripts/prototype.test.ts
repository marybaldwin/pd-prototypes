import { execSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

const hasGhAuth = (() => {
	try {
		execSync('gh auth status', { encoding: 'utf-8', stdio: 'pipe' });
		return true;
	} catch {
		return false;
	}
})();

const cli = (args: string) => {
	try {
		return execSync(`npx tsx scripts/prototype.ts ${args} 2>&1`, {
			encoding: 'utf-8',
			timeout: 30000,
			env: { ...process.env, NODE_ENV: 'test', NO_COLOR: '1' },
		}).trim();
	} catch (error: unknown) {
		const execError = error as { stdout?: string; stderr?: string; status?: number };
		// Combine stdout and stderr - error messages go to stderr
		const output = [execError.stdout ?? '', execError.stderr ?? ''].join('\n').trim();
		return output;
	}
};

describe('prototype CLI', () => {
	describe('help', () => {
		it('shows help with --help flag', () => {
			const output = cli('--help');
			expect(output).toContain('prototype – CLI for managing Grafana prototypes');
			expect(output).toContain('Commands:');
			expect(output).toContain('create <name>');
			expect(output).toContain('list [options]');
			expect(output).toContain('publish [options]');
		});

		it('shows help with help command', () => {
			const output = cli('help');
			expect(output).toContain('prototype – CLI for managing Grafana prototypes');
		});

		it('shows help with no arguments', () => {
			const output = cli('');
			expect(output).toContain('prototype – CLI for managing Grafana prototypes');
		});

		it('shows error for unknown command', () => {
			const output = cli('nonexistent');
			expect(output).toContain('Unknown command: nonexistent');
		});
	});

	describe('create', () => {
		it('fails without a name', () => {
			const output = cli('create');
			expect(output).toContain('Missing prototype name');
		});

		it('fails with invalid name', () => {
			const output = cli('create "Invalid Name"');
			expect(output).toContain('Invalid name');
		});

		it('fails with uppercase name', () => {
			const output = cli('create MyDashboard');
			expect(output).toContain('Invalid name');
		});
	});

	describe('switch', () => {
		it.skipIf(!hasGhAuth)('shows interactive picker without a name', () => {
			const output = cli('switch');
			expect(output).toContain('Select a prototype');
		});
	});

	describe('delete', () => {
		it('fails without a name', () => {
			const output = cli('delete');
			expect(output).toContain('Missing prototype name');
		});

		it.skipIf(!hasGhAuth)("rejects deleting another user's prototype", () => {
			const output = cli('delete otheruser/some-proto');
			expect(output).toContain("Cannot delete another user's prototype");
		});
	});

	describe('fork', () => {
		it('fails without a source', () => {
			const output = cli('fork');
			expect(output).toContain('Missing source prototype');
		});
	});

	describe('status', () => {
		it('shows status on non-prototype branch', () => {
			const output = cli('status');
			expect(output).toContain('not a prototype branch');
			expect(output).toContain('npx prototype create');
		});
	});
});
