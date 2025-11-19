import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execWithTimeout, stripAnsi } from './command.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface MCPTool {
	name: string;
	description?: string;
	inputSchema?: Record<string, unknown>;
	[key: string]: unknown;
}

export interface MCPServer {
	name: string;
	connection: string;
	connected: boolean;
	status: string;
	scope: string;
	agents: string[];
	tools?: MCPTool[];
	healthy?: boolean;
}

export interface MCPServerConfig {
	name: string;
	scope: string;
	command?: string;
	args?: string[];
	env?: Record<string, string>;
	type?: string;
}

/**
 * Parse MCP list output from CLI tools
 */
export function parseMcpListOutput(
	output: string,
	agent: 'claude' | 'cursor',
): MCPServer[] {
	const cleanOutput = stripAnsi(output);
	const lines = cleanOutput
		.split('\n')
		.filter((line) => line.trim() && line.includes(':'));

	return lines
		.map((line): MCPServer | null => {
			// Claude format: "name: details - ✓ Connected" or "name: details - ✗ Error"
			const claudeMatch = line.match(/^([^:]+):\s*(.+?)\s*-\s*([✓✗])\s*(\w+)/);
			if (claudeMatch) {
				const [, name, connection, statusIcon, statusText] = claudeMatch;
				return {
					name: name.trim(),
					connection: connection.trim(),
					connected: statusIcon === '✓',
					status: statusText.trim(),
					scope: agent,
					agents: [agent],
				};
			}

			// Cursor format: "name: status" (e.g., "grafana-ui: ready")
			const cursorMatch = line.match(/^([^:]+):\s*(.+)$/);
			if (cursorMatch && agent === 'cursor') {
				const [, name, status] = cursorMatch;
				const statusText = status.trim();
				return {
					name: name.trim(),
					connection: statusText,
					connected:
						statusText.toLowerCase() === 'ready' ||
						statusText.toLowerCase().includes('connected'),
					status: statusText,
					scope: agent,
					agents: [agent],
				};
			}

			return null;
		})
		.filter((server): server is MCPServer => server !== null);
}

/**
 * Normalize server names for comparison
 */
export function normalizeServerName(name: string): string {
	return name.toLowerCase().replace(/[\s_-]+/g, '');
}

/**
 * Read MCP server configurations from project files
 */
export async function readMcpConfigs(): Promise<Map<string, MCPServerConfig>> {
	const configuredServers = new Map<string, MCPServerConfig>();
	const projectRoot = path.join(__dirname, '..', '..');

	// Read from .mcp.json (Claude Code)
	try {
		const mcpConfigPath = path.join(projectRoot, '.mcp.json');
		const mcpConfig = JSON.parse(await fs.readFile(mcpConfigPath, 'utf-8'));
		if (mcpConfig.mcpServers) {
			Object.keys(mcpConfig.mcpServers).forEach((name) => {
				const normalized = normalizeServerName(name);
				const config = mcpConfig.mcpServers[name];
				if (!configuredServers.has(normalized)) {
					configuredServers.set(normalized, {
						name,
						scope: 'project',
						type: config.type || 'stdio',
						command: config.command,
						args: config.args,
						env: config.env,
					});
				}
			});
		}
	} catch {
		// .mcp.json doesn't exist - that's okay
	}

	// Read from .cursor/mcp.json (Cursor)
	try {
		const cursorMcpPath = path.join(projectRoot, '.cursor', 'mcp.json');
		const cursorMcpConfig = JSON.parse(
			await fs.readFile(cursorMcpPath, 'utf-8'),
		);
		if (cursorMcpConfig.mcpServers) {
			Object.keys(cursorMcpConfig.mcpServers).forEach((name) => {
				const normalized = normalizeServerName(name);
				const config = cursorMcpConfig.mcpServers[name];
				if (!configuredServers.has(normalized)) {
					configuredServers.set(normalized, {
						name,
						scope: 'project',
						type: config.url ? 'http' : 'stdio',
						command: config.command,
						args: config.args,
						env: config.env,
					});
				}
			});
		}
	} catch {
		// .cursor/mcp.json doesn't exist - that's okay
	}

	return configuredServers;
}

/**
 * Get tools for an MCP server
 */
export async function getMcpServerTools(
	serverName: string,
	_configuredServers: Map<string, MCPServerConfig>,
): Promise<{ tools: MCPTool[]; healthy: boolean }> {
	// Method 1: Try cursor-agent first (works if Cursor is running and server is connected)
	try {
		const output = await execWithTimeout(
			`cursor-agent mcp list-tools "${serverName}"`,
			3000,
		);

		const cleanOutput = stripAnsi(output);
		const lines = cleanOutput.split('\n');

		// Find the tools list section and parse tools (handling multiline parameters)
		const tools: MCPTool[] = [];
		let inToolsList = false;
		let currentTool: { name: string; parameters: string[] } | null = null;

		for (let i = 0; i < lines.length; i++) {
			const line = lines[i];

			if (line.includes('Tools for')) {
				inToolsList = true;
				continue;
			}

			if (!inToolsList) continue;

			if (line.trim().startsWith('-')) {
				// Save previous tool if exists
				if (currentTool) {
					tools.push(currentTool);
				}

				// Parse tool line: "- tool_name (param1, param2, param3"
				// Parameters might continue on next line
				const match = line.match(/^-\s+([^\s(]+)\s*\(([^)]*)/);
				if (match) {
					const [, name, paramsStr] = match;
					const params = paramsStr
						.split(',')
						.map((p) => p.trim())
						.filter((p) => p.length > 0);

					currentTool = {
						name: name.trim(),
						parameters: params,
					};

					// Check if parameters are closed on this line
					if (line.includes(')')) {
						tools.push(currentTool);
						currentTool = null;
					}
				}
			} else if (currentTool && line.trim()) {
				// Continuation of parameters from previous line
				const paramMatch = line.match(/([^)]+)/);
				if (paramMatch) {
					const moreParams = paramMatch[1]
						.split(',')
						.map((p) => p.trim())
						.filter((p) => p.length > 0);
					currentTool.parameters.push(...moreParams);
				}

				// Check if parameters are closed on this line
				if (line.includes(')')) {
					tools.push(currentTool);
					currentTool = null;
				}
			}
		}

		// Don't forget the last tool if still open
		if (currentTool) {
			tools.push(currentTool);
		}

		return { tools, healthy: true };
	} catch (_cursorError: unknown) {
		console.log(
			`cursor-agent failed for ${serverName}, trying direct stdio connection...`,
		);
	}

	// Method 2: Try claude mcp list for Claude Code compatibility
	try {
		const output = await execWithTimeout(
			`claude mcp inspect ${serverName} 2>/dev/null || echo ""`,
			3000,
		);

		// If we got output, try to parse it
		if (output.trim()) {
			// For now, just return empty as claude doesn't have a direct inspect command
			// The cursor-agent method above is the primary way to get tools
			console.log(
				`Claude Code inspection not yet implemented for ${serverName}`,
			);
		}
	} catch (error: unknown) {
		const message = error instanceof Error ? error.message : 'Unknown error';
		console.log(`Claude MCP inspect failed for ${serverName}:`, message);
	}

	return { tools: [], healthy: false };
}

/**
 * Fetch all MCP servers from both Claude and Cursor
 */
export async function fetchAllMcpServers(): Promise<MCPServer[]> {
	const allServers: MCPServer[] = [];

	// Check Claude Code MCP servers
	try {
		const claudeOutput = await execWithTimeout('claude mcp list', 3000);
		const claudeServers = parseMcpListOutput(claudeOutput, 'claude');
		allServers.push(...claudeServers);
	} catch (error: unknown) {
		const message = error instanceof Error ? error.message : 'Unknown error';
		console.log('Claude MCP check skipped:', message);
	}

	// Check Cursor MCP servers
	try {
		const cursorOutput = await execWithTimeout('cursor-agent mcp list', 3000);
		const cursorServers = parseMcpListOutput(cursorOutput, 'cursor');
		allServers.push(...cursorServers);
	} catch (error: unknown) {
		const message = error instanceof Error ? error.message : 'Unknown error';
		console.log('Cursor MCP check skipped:', message);
	}

	return allServers;
}

/**
 * Merge configured servers with connected servers
 */
export function mergeMcpServers(
	configuredServers: Map<string, MCPServerConfig>,
	connectedServers: MCPServer[],
): Map<string, MCPServer> {
	const serverMap = new Map<string, MCPServer>();

	// Initialize with configured servers
	configuredServers.forEach((config, normalized) => {
		serverMap.set(normalized, {
			name: config.name,
			connection: 'Configured',
			connected: false,
			status: 'Not connected',
			scope: config.scope,
			agents: [],
		});
	});

	// Update with connection status from CLI outputs
	for (const server of connectedServers) {
		if (!server.connected) continue; // Only process connected servers

		const normalized = normalizeServerName(server.name);
		const existing = serverMap.get(normalized);

		if (existing) {
			// Update existing server with connection info
			existing.connection = server.connection;
			existing.connected = true;
			existing.status = server.status;
			// Merge agents arrays, avoiding duplicates
			for (const agent of server.agents) {
				if (!existing.agents.includes(agent)) {
					existing.agents.push(agent);
				}
			}
		} else {
			// Server not in config files but detected by CLI (global server)
			serverMap.set(normalized, {
				name: server.name,
				connection: server.connection,
				connected: true,
				status: server.status,
				scope: 'global',
				agents: [...server.agents],
			});
		}
	}

	return serverMap;
}
