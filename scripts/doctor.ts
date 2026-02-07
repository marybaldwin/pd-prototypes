import { execSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import pc from 'picocolors';

const projectRoot = process.cwd();

interface CheckResult {
	name: string;
	passed: boolean;
	message: string;
	suggestion?: string;
}

const results: CheckResult[] = [];

function addCheck(result: CheckResult): void {
	results.push(result);
	const icon = result.passed ? pc.green('✔') : pc.red('✘');
	console.log(
		`${icon} ${pc.bold(result.name)}: ${result.passed ? result.message : pc.red(result.message)}`,
	);
	if (!result.passed && result.suggestion) {
		console.log(`  ${pc.yellow('→')} ${pc.dim(result.suggestion)}`);
	}
}

function run(cmd: string): string {
	return execSync(cmd, { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'ignore'] }).trim();
}

function checkPort(port: number): boolean {
	try {
		const result = execSync(`lsof -i :${port} -sTCP:LISTEN -t`, {
			encoding: 'utf8',
			stdio: ['pipe', 'pipe', 'ignore'],
		}).trim();
		return result.length === 0; // Empty = available
	} catch {
		return true; // lsof error = port available
	}
}

async function main() {
	console.log(`\n${pc.bold('Health Check')}`);
	console.log(`${pc.dim('─'.repeat(50))}\n`);
	console.log(`${pc.dim('Core Requirements:')}\n`);

	// 1. Node.js version
	const nodeVersion = process.version;
	const majorVersion = parseInt(nodeVersion.slice(1).split('.')[0], 10);
	const minVersion = 24;

	addCheck({
		name: 'Node.js',
		passed: majorVersion >= minVersion,
		message:
			majorVersion >= minVersion
				? `${nodeVersion} (>= ${minVersion})`
				: `${nodeVersion} (need >= ${minVersion})`,
		suggestion:
			majorVersion < minVersion ? 'Install Volta: curl https://get.volta.sh | bash' : undefined,
	});

	// 2. npm
	try {
		const npmVersion = run('npm --version');
		addCheck({ name: 'npm', passed: true, message: `v${npmVersion}` });
	} catch {
		addCheck({
			name: 'npm',
			passed: false,
			message: 'Not found',
			suggestion: 'npm should be installed with Node.js',
		});
	}

	// 3. Git
	try {
		const gitVersion = run('git --version');
		addCheck({ name: 'Git', passed: true, message: gitVersion });
	} catch {
		addCheck({
			name: 'Git',
			passed: false,
			message: 'Not found',
			suggestion: 'Download from https://git-scm.com/downloads',
		});
	}

	// 4. GitHub CLI (gh)
	try {
		const ghVersion = run('gh --version').split('\n')[0];
		addCheck({ name: 'GitHub CLI', passed: true, message: ghVersion });
	} catch {
		addCheck({
			name: 'GitHub CLI',
			passed: false,
			message: 'Not found',
			suggestion: 'Install: brew install gh',
		});
	}

	// 5. gh auth status
	try {
		const authOutput = run('gh auth status');
		const usernameMatch = authOutput.match(/Logged in to .+ account (.+?)[\s(]/);
		const username = usernameMatch ? usernameMatch[1] : 'authenticated';
		addCheck({
			name: 'GitHub auth',
			passed: true,
			message: `Authenticated (${username})`,
		});
	} catch {
		addCheck({
			name: 'GitHub auth',
			passed: false,
			message: 'Not authenticated',
			suggestion: 'Run: gh auth login',
		});
	}

	// 6. Dependencies
	const nodeModulesPath = join(projectRoot, 'node_modules');
	const depsInstalled = existsSync(nodeModulesPath);
	addCheck({
		name: 'Dependencies',
		passed: depsInstalled,
		message: depsInstalled ? 'Installed' : 'Not installed',
		suggestion: depsInstalled ? undefined : 'Run: npm install',
	});

	// 7. Grafana icons
	const iconsBasePath = join(projectRoot, 'public', 'build', 'img', 'icons');
	const iconDirs = ['mono', 'solid', 'unicons', 'custom'];
	let totalIconCount = 0;

	for (const dir of iconDirs) {
		const dirPath = join(iconsBasePath, dir);
		if (existsSync(dirPath)) {
			totalIconCount += readdirSync(dirPath).filter((f) => f.endsWith('.svg')).length;
		}
	}

	if (totalIconCount > 100) {
		addCheck({
			name: 'Grafana icons',
			passed: true,
			message: `${totalIconCount} icons downloaded`,
		});
	} else {
		addCheck({
			name: 'Grafana icons',
			passed: false,
			message: totalIconCount > 0 ? `Only ${totalIconCount} icons (incomplete)` : 'Not downloaded',
			suggestion: 'Run: npm run sync-icons',
		});
	}

	// 8. Fonts
	const fontsPath = join(projectRoot, 'public', 'fonts', 'inter');
	if (existsSync(fontsPath)) {
		const fontCount = readdirSync(fontsPath).filter((f) => f.endsWith('.woff2')).length;
		addCheck({
			name: 'Fonts',
			passed: fontCount > 0,
			message: fontCount > 0 ? `${fontCount} fonts downloaded` : 'Not downloaded',
			suggestion: fontCount === 0 ? 'Run: npm run download-fonts' : undefined,
		});
	} else {
		addCheck({
			name: 'Fonts',
			passed: false,
			message: 'Not downloaded',
			suggestion: 'Run: npm run download-fonts',
		});
	}

	// 9. Dev server port
	const portAvailable = checkPort(5200);
	const devServerRunning = !portAvailable;

	if (devServerRunning) {
		console.log(
			`\n${pc.green('✔')} ${pc.bold('Dev server')}: Running on ${pc.cyan('http://localhost:5200')}`,
		);
	} else {
		addCheck({ name: 'Port 5200', passed: true, message: 'Available' });
	}

	// Optional Features
	console.log(`\n${pc.dim('Optional:')}\n`);

	try {
		const voltaVersion = run('volta --version');
		console.log(`${pc.green('✔')} ${pc.bold('Volta')}: v${voltaVersion}`);
	} catch {
		console.log(`${pc.dim('·')} ${pc.bold('Volta')}: ${pc.dim('Not installed (optional)')}`);
	}

	try {
		run('claude --version');
		console.log(`${pc.green('✔')} ${pc.bold('Claude CLI')}: Available`);
	} catch {
		console.log(`${pc.dim('·')} ${pc.bold('Claude CLI')}: ${pc.dim('Not found (optional)')}`);
	}

	// Figma MCP server (HTTP on port 3845)
	const figmaPort = 3845;
	const figmaRunning = !checkPort(figmaPort);
	if (figmaRunning) {
		console.log(
			`${pc.green('✔')} ${pc.bold('Figma MCP')}: Running on ${pc.cyan(`http://127.0.0.1:${figmaPort}`)}`,
		);
	} else {
		console.log(
			`${pc.dim('·')} ${pc.bold('Figma MCP')}: ${pc.dim('Not running (start Figma Dev Mode to enable)')}`,
		);
	}

	// grafana-ui MCP server (uses gh auth token automatically)
	try {
		run('gh auth token');
		console.log(
			`${pc.green('✔')} ${pc.bold('grafana-ui MCP')}: ${pc.dim('gh auth token available')}`,
		);
	} catch {
		console.log(
			`${pc.dim('·')} ${pc.bold('grafana-ui MCP')}: ${pc.dim('Needs gh auth login (optional)')}`,
		);
	}

	// Summary
	const passedCount = results.filter((r) => r.passed).length;
	const totalCount = results.length;

	console.log(`\n${pc.dim('─'.repeat(50))}`);

	if (passedCount === totalCount) {
		console.log(`${pc.green(pc.bold('All checks passed.'))} Ready to prototype.`);

		// Context-aware next steps
		const currentBranch = run('git rev-parse --abbrev-ref HEAD');

		if (devServerRunning) {
			console.log(`\n  ${pc.dim('Dev server running at')} ${pc.cyan('http://localhost:5200')}\n`);
		} else if (currentBranch === 'main' || currentBranch === 'cli-migration') {
			console.log(`\n  ${pc.dim('Next:')} npx prototype create ${pc.cyan('<name>')}\n`);
		} else if (currentBranch.startsWith('p/')) {
			console.log(`\n  ${pc.dim('Next:')} npm run dev\n`);
		} else {
			console.log(`\n  ${pc.dim('Next:')} npx prototype --help\n`);
		}

		process.exit(0);
	} else {
		const failedCount = totalCount - passedCount;
		console.log(`${pc.yellow(pc.bold(`${failedCount} check(s) need attention.`))}`);
		console.log(`\n  ${pc.dim('Follow the suggestions above to resolve issues.')}\n`);
		process.exit(1);
	}
}

main();
