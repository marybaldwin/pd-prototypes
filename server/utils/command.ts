import { type ChildProcess, spawn } from 'node:child_process';

/**
 * Strip ANSI escape codes from string
 */
export function stripAnsi(str: string): string {
	return (
		str
			// biome-ignore lint/suspicious/noControlCharactersInRegex: ANSI escape sequences require control characters
			.replace(/\u001b\[[0-9;]*[a-zA-Z]/g, '')
			// biome-ignore lint/suspicious/noControlCharactersInRegex: ANSI escape sequences require control characters
			.replace(/\u001b\[[\d;]*[HJKmsu]/g, '')
	);
}

/**
 * Execute a command with enforced timeout that kills child processes
 */
export function execWithTimeout(
	command: string,
	timeoutMs: number,
): Promise<string> {
	return new Promise((resolve, reject) => {
		// Parse command respecting quotes
		const parts = command.match(/(?:[^\s"]+|"[^"]*")+/g) || [];
		const cmd = parts[0];
		if (!cmd) {
			reject(new Error('Invalid command'));
			return;
		}
		const args = parts.slice(1).map((arg) => arg.replace(/^"|"$/g, '')); // Remove quotes

		const child: ChildProcess = spawn(cmd, args, {
			env: {
				...process.env,
				HOME: process.env.HOME,
				PATH: `${process.env.HOME}/.local/bin:${process.env.PATH}`,
			},
		});

		let stdout = '';
		let stderr = '';
		let timedOut = false;

		const timeout = setTimeout(() => {
			timedOut = true;
			child.kill('SIGKILL'); // Force kill the process
			reject(new Error(`Command timed out after ${timeoutMs}ms: ${command}`));
		}, timeoutMs);

		child.stdout?.on('data', (data: Buffer) => {
			stdout += data.toString();
		});

		child.stderr?.on('data', (data: Buffer) => {
			stderr += data.toString();
		});

		child.on('close', (code: number) => {
			clearTimeout(timeout);
			if (timedOut) return; // Already rejected

			if (code === 0) {
				resolve(stdout);
			} else {
				reject(
					new Error(`Command failed with code ${code}: ${stderr || stdout}`),
				);
			}
		});

		child.on('error', (error: Error) => {
			clearTimeout(timeout);
			if (!timedOut) {
				reject(error);
			}
		});
	});
}
