import { describe, expect, it } from 'vitest';
import {
	mergeMcpServers,
	normalizeServerName,
	parseMcpListOutput,
} from './mcp-helpers.js';

describe('normalizeServerName', () => {
	it('should convert to lowercase', () => {
		expect(normalizeServerName('Grafana-UI')).toBe('grafanaui');
	});

	it('should remove spaces', () => {
		expect(normalizeServerName('My Server Name')).toBe('myservername');
	});

	it('should remove hyphens', () => {
		expect(normalizeServerName('my-server-name')).toBe('myservername');
	});

	it('should remove underscores', () => {
		expect(normalizeServerName('my_server_name')).toBe('myservername');
	});

	it('should handle mixed separators', () => {
		expect(normalizeServerName('My-Server_Name Test')).toBe('myservernametest');
	});
});

describe('parseMcpListOutput', () => {
	it('should parse Claude format with connected status', () => {
		const output = 'grafana-ui: stdio - ✓ Connected';
		const result = parseMcpListOutput(output, 'claude');

		expect(result).toHaveLength(1);
		expect(result[0]).toEqual({
			name: 'grafana-ui',
			connection: 'stdio',
			connected: true,
			status: 'Connected',
			scope: 'claude',
			agents: ['claude'],
		});
	});

	it('should parse Claude format with error status', () => {
		const output = 'broken-server: http - ✗ Error';
		const result = parseMcpListOutput(output, 'claude');

		expect(result).toHaveLength(1);
		expect(result[0]).toEqual({
			name: 'broken-server',
			connection: 'http',
			connected: false,
			status: 'Error',
			scope: 'claude',
			agents: ['claude'],
		});
	});

	it('should parse Cursor format', () => {
		const output = 'grafana-ui: ready';
		const result = parseMcpListOutput(output, 'cursor');

		expect(result).toHaveLength(1);
		expect(result[0]).toEqual({
			name: 'grafana-ui',
			connection: 'ready',
			connected: true,
			status: 'ready',
			scope: 'cursor',
			agents: ['cursor'],
		});
	});

	it('should handle multiple servers', () => {
		const output = `grafana-ui: stdio - ✓ Connected
figma: http - ✓ Connected
broken: stdio - ✗ Error`;
		const result = parseMcpListOutput(output, 'claude');

		expect(result).toHaveLength(3);
		expect(result[0].name).toBe('grafana-ui');
		expect(result[1].name).toBe('figma');
		expect(result[2].name).toBe('broken');
	});

	it('should ignore lines without colons', () => {
		const output = `Header line
grafana-ui: stdio - ✓ Connected
Footer line`;
		const result = parseMcpListOutput(output, 'claude');

		expect(result).toHaveLength(1);
		expect(result[0].name).toBe('grafana-ui');
	});
});

describe('mergeMcpServers', () => {
	it('should initialize with configured servers', () => {
		const configured = new Map([
			[
				'grafanaui',
				{
					name: 'grafana-ui',
					scope: 'project',
					command: 'node',
					args: ['server.js'],
				},
			],
		]);

		const result = mergeMcpServers(configured, []);
		const servers = Array.from(result.values());

		expect(servers).toHaveLength(1);
		expect(servers[0]).toMatchObject({
			name: 'grafana-ui',
			connected: false,
			scope: 'project',
		});
	});

	it('should merge connected servers with configured servers', () => {
		const configured = new Map([
			[
				'grafanaui',
				{
					name: 'grafana-ui',
					scope: 'project',
					command: 'node',
				},
			],
		]);

		const connected = [
			{
				name: 'grafana-ui',
				connection: 'stdio',
				connected: true,
				status: 'Connected',
				scope: 'claude',
				agents: ['claude'],
			},
		];

		const result = mergeMcpServers(configured, connected);
		const servers = Array.from(result.values());

		expect(servers).toHaveLength(1);
		expect(servers[0]).toMatchObject({
			name: 'grafana-ui',
			connected: true,
			connection: 'stdio',
			status: 'Connected',
			agents: ['claude'],
		});
	});

	it('should add global servers not in config', () => {
		const configured = new Map();

		const connected = [
			{
				name: 'global-server',
				connection: 'http',
				connected: true,
				status: 'Connected',
				scope: 'cursor',
				agents: ['cursor'],
			},
		];

		const result = mergeMcpServers(configured, connected);
		const servers = Array.from(result.values());

		expect(servers).toHaveLength(1);
		expect(servers[0]).toMatchObject({
			name: 'global-server',
			scope: 'global',
			connected: true,
		});
	});

	it('should aggregate multiple agents for same server', () => {
		const configured = new Map([
			[
				'grafanaui',
				{
					name: 'grafana-ui',
					scope: 'project',
					command: 'node',
				},
			],
		]);

		const connected = [
			{
				name: 'grafana-ui',
				connection: 'stdio',
				connected: true,
				status: 'Connected',
				scope: 'claude',
				agents: ['claude'],
			},
			{
				name: 'grafana-ui',
				connection: 'stdio',
				connected: true,
				status: 'Connected',
				scope: 'cursor',
				agents: ['cursor'],
			},
		];

		const result = mergeMcpServers(configured, connected);
		const servers = Array.from(result.values());

		expect(servers).toHaveLength(1);
		expect(servers[0].agents).toEqual(['claude', 'cursor']);
	});

	it('should skip disconnected servers in merge', () => {
		const configured = new Map([
			['server1', { name: 'server-1', scope: 'project', command: 'node' }],
		]);

		const connected = [
			{
				name: 'server-2',
				connection: 'stdio',
				connected: false, // Not connected
				status: 'Error',
				scope: 'claude',
				agents: ['claude'],
			},
		];

		const result = mergeMcpServers(configured, connected);
		const servers = Array.from(result.values());

		// Should only have configured server, not the disconnected one
		expect(servers).toHaveLength(1);
		expect(servers[0].name).toBe('server-1');
	});
});
