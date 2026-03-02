#!/usr/bin/env npx tsx
import pc from 'picocolors';
import { cmdCreate } from './prototype/commands/create.js';
import { cmdDelete } from './prototype/commands/delete.js';
import { cmdFork } from './prototype/commands/fork.js';
import { cmdList } from './prototype/commands/list.js';
import { cmdOpen } from './prototype/commands/open.js';
import { cmdPublish } from './prototype/commands/publish.js';
import { cmdSave } from './prototype/commands/save.js';
import { cmdStatus } from './prototype/commands/status.js';
import { cmdSwitch } from './prototype/commands/switch.js';
import { cmdUpdate } from './prototype/commands/update.js';

// ─── Args parsing ─────────────────────────────────────────────────────────────

interface ParsedArgs {
	command: string;
	positional: string[];
	flags: Record<string, string | boolean>;
}

function parseArgs(argv: string[]): ParsedArgs {
	const args = argv.slice(2); // skip node + script path
	const positional: string[] = [];
	const flags: Record<string, string | boolean> = {};
	let command = 'help';

	for (let i = 0; i < args.length; i++) {
		const arg = args[i];
		if (arg.startsWith('--')) {
			const key = arg.slice(2);
			const next = args[i + 1];
			if (next && !next.startsWith('--')) {
				flags[key] = next;
				i++;
			} else {
				flags[key] = true;
			}
		} else if (command === 'help' && positional.length === 0) {
			// First non-flag arg is the command
			command = arg;
		} else {
			positional.push(arg);
		}
	}

	return { command, positional, flags };
}

// ─── Help ─────────────────────────────────────────────────────────────────────

function cmdHelp(): void {
	const cmd = (name: string, args: string, desc: string) =>
		`    ${pc.bold(name)} ${pc.cyan(args)}${' '.repeat(Math.max(1, 24 - name.length - args.length))}${pc.dim(desc)}`;

	const flag = (name: string, desc: string) =>
		`    ${pc.yellow(name)}${' '.repeat(Math.max(1, 26 - name.length))}${pc.dim(desc)}`;

	console.log(`
  ${pc.bold('prototype')} ${pc.dim('– CLI for managing Grafana prototypes')}

  ${pc.dim('Usage:')}
    npx prototype ${pc.cyan('<command>')} [options]

  ${pc.dim('Commands:')}
${cmd('create', '<name>', 'Create a new prototype branch')}
${cmd('list', '[options]', 'List prototypes')}
${cmd('switch', '[name]', 'Interactive picker, or switch by name')}
${cmd('status', '', 'Show current prototype status')}
${cmd('save', '[--message "..."]', 'Commit changes locally without pushing')}
${cmd('publish', '[options]', 'Push and create/update PR')}
${cmd('delete', '<name>', 'Delete a prototype (confirms first)')}
${cmd('fork', '<user/name>', 'Fork an existing prototype')}
${cmd('update', '[--abort]', 'Pull latest kit from main')}
${cmd('open', '', 'Open preview URL in browser')}

  ${pc.dim('Filters (list & switch):')}
${flag('--all', "Show all users' prototypes")}
${flag('--user <query>', 'Search by username, author name, or email')}
${flag('--filter <keyword>', 'Filter by keyword')}

  ${pc.dim('Options:')}
${flag('--message <msg>', 'Commit message for save')}
${flag('--force', 'Skip confirmation prompts')}
${flag('--help', 'Show this help message')}

  ${pc.dim('Examples:')}
    ${pc.dim('$')} npx prototype create my-dashboard
    ${pc.dim('$')} npx prototype list --all
    ${pc.dim('$')} npx prototype switch --user alice
    ${pc.dim('$')} npx prototype publish --tags "dashboard,nav"
    ${pc.dim('$')} npx prototype fork alice/dashboard
`);
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
	const { command, positional, flags } = parseArgs(process.argv);

	if (flags.help || command === 'help') {
		cmdHelp();
		process.exit(0);
	}

	switch (command) {
		case 'create':
			cmdCreate(positional, flags);
			break;
		case 'list':
		case 'ls':
			cmdList(flags);
			break;
		case 'switch':
			await cmdSwitch(positional, flags);
			break;
		case 'status':
			cmdStatus();
			break;
		case 'save':
			cmdSave(flags);
			break;
		case 'publish':
			cmdPublish(flags);
			break;
		case 'delete':
		case 'rm':
			await cmdDelete(positional, flags);
			break;
		case 'fork':
			cmdFork(positional, flags);
			break;
		case 'update':
			cmdUpdate(flags);
			break;
		case 'open':
			cmdOpen();
			break;
		default:
			console.error(`\n${pc.red('✘')} Unknown command: ${pc.bold(command)}`);
			cmdHelp();
			process.exit(1);
	}
}

main();
