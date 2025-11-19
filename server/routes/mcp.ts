import { Router } from 'express';
import { asyncHandler } from '../middleware/error-handler.js';
import {
	fetchAllMcpServers,
	getMcpServerTools,
	mergeMcpServers,
	readMcpConfigs,
} from '../utils/mcp-helpers.js';

const router = Router();

/**
 * Get MCP server status
 */
router.get(
	'/mcp-status',
	asyncHandler(async (_req, res) => {
		// Read ALL configured MCP servers to show even if disconnected
		const configuredServers = await readMcpConfigs();

		// Fetch connected servers from CLI tools
		const connectedServers = await fetchAllMcpServers();

		// Merge configured and connected servers
		const serverMap = mergeMcpServers(configuredServers, connectedServers);
		const servers = Array.from(serverMap.values());

		// Fetch tools for each connected server
		const serversWithTools = await Promise.all(
			servers.map(async (server) => {
				if (server.connected) {
					const { tools, healthy } = await getMcpServerTools(
						server.name,
						configuredServers,
					);
					return {
						...server,
						tools,
						healthy, // true = actively connected, false = registered but failing
					};
				}
				return { ...server, tools: [], healthy: false };
			}),
		);

		res.json({ servers: serversWithTools });
	}),
);

export default router;
