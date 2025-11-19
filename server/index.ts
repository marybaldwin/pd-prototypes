import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync, spawn, ChildProcess } from 'child_process';
import simpleGit from 'simple-git';
import { GitOperations, getRepoInfo } from './git';
import { GitHubOperations } from './github';
import { PrototypeOperations } from './prototype';

dotenv.config({ path: '.env.local', quiet: true });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.join(__dirname, '..', '.env.local');

const app = express();
app.use(express.json());
app.use(cors({ origin: 'http://localhost:5200' }));

// Token stored in .env.local and loaded into memory for the server session
let currentToken: string | null = process.env.GITHUB_TOKEN || null;
let currentUsername: string | null = null;
let repoInfo: { owner: string; repo: string } | null = null;


// If token exists, load username
if (currentToken && repoInfo) {
  try {
    const github = getGitHubOps();
    if (github) {
      const user = await github.getUser();
      currentUsername = user.username;
    }
  } catch (error) {
    console.error('Failed to load GitHub user:', error);
  }
}

// Initialize repo info on startup
(async () => {
  repoInfo = await getRepoInfo();
  if (repoInfo) {
    console.log(`Repository: ${repoInfo.owner}/${repoInfo.repo}`);
  } else {
    console.warn('Could not detect repository info from git remote');
  }
})();

// Helper to get GitHub operations instance
function getGitHubOps(): GitHubOperations | null {
  if (!currentToken || !repoInfo) return null;
  return new GitHubOperations({
    token: currentToken,
    owner: repoInfo.owner,
    repo: repoInfo.repo
  });
}

// Helper to get Git operations instance
function getGitOps(): GitOperations | null {
  if (!currentToken || !currentUsername || !repoInfo) return null;
  return new GitOperations({
    token: currentToken,
    username: currentUsername,
    repoOwner: repoInfo.owner,
    repoName: repoInfo.repo
  });
}

// Helper to get Prototype operations instance
function getPrototypeOps(): PrototypeOperations | null {
  const gitOps = getGitOps();
  const githubOps = getGitHubOps();
  
  if (!gitOps || !githubOps || !currentUsername || !repoInfo) return null;
  
  const repoRoot = path.resolve(__dirname, '..');
  const git = simpleGit(repoRoot);
  
  return new PrototypeOperations(
    git,
    gitOps,
    githubOps,
    currentUsername,
    repoInfo.owner,
    repoInfo.repo
  );
}

// Health check
app.get('/health', (_req, res) => {
  res.json({ ok: true, configured: !!currentToken });
});

// Setup: Get status
app.get('/setup/status', async (_req, res) => {
  try {
    if (!currentToken) {
      return res.json({ configured: false });
    }

    const github = getGitHubOps();
    if (!github) {
      return res.json({ configured: false });
    }

    const user = await github.getUser();
    currentUsername = user.username;

    res.json({
      configured: true,
      username: user.username
    });
  } catch (error) {
    res.json({ configured: false });
  }
});

// Setup: Validate token
app.post('/setup/validate-token', async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ valid: false, error: 'Token is required' });
    }

    if (!repoInfo) {
      return res.status(400).json({ valid: false, error: 'Repository info not available' });
    }

    const validation = await GitHubOperations.validateToken(token);
    
    if (!validation.valid) {
      return res.json(validation);
    }

    // Also check repo access
    const github = new GitHubOperations({
      token,
      owner: repoInfo.owner,
      repo: repoInfo.repo
    });
    
    const hasAccess = await github.checkRepoAccess();
    if (!hasAccess) {
      return res.json({
        valid: false,
        error: 'Token does not have access to this repository'
      });
    }

    res.json({
      valid: true,
      username: validation.username
    });
  } catch (error: any) {
    res.status(500).json({ valid: false, error: error.message });
  }
});

// Setup: Save token
app.post('/setup/save-token', async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ success: false, error: 'Token is required' });
    }

    // Read existing .env.local (if it exists) to preserve other variables
    let existingEnvContent = '';
    try {
      existingEnvContent = await fs.readFile(envPath, 'utf-8');
    } catch {
      // File doesn't exist yet, that's fine
    }

    // Parse lines and update/add GITHUB_TOKEN while preserving comments and formatting
    const lines = existingEnvContent.split('\n');
    let tokenUpdated = false;
    
    const newLines = lines.map(line => {
      // Check if this line sets GITHUB_TOKEN
      const match = line.match(/^\s*GITHUB_TOKEN\s*=/);
      if (match) {
        tokenUpdated = true;
        return `GITHUB_TOKEN=${token}`;
      }
      return line;
    });
    
    // If GITHUB_TOKEN wasn't found, add it at the end
    if (!tokenUpdated) {
      // Remove trailing empty lines, add token, then add final newline
      while (newLines.length > 0 && newLines[newLines.length - 1].trim() === '') {
        newLines.pop();
      }
      newLines.push(`GITHUB_TOKEN=${token}`);
    }
    
    const newEnvContent = newLines.join('\n') + '\n';
    await fs.writeFile(envPath, newEnvContent, { mode: 0o600 });

    currentToken = token;

    // Get username
    const github = getGitHubOps();
    if (github) {
      const user = await github.getUser();
      currentUsername = user.username;
    }

    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// API: Get user info
app.get('/api/user', async (_req, res) => {
  try {
    const github = getGitHubOps();
    if (!github) {
      return res.status(401).json({ error: 'Not configured' });
    }

    const user = await github.getUser();
    res.json(user);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// API: Validate prototype name
app.get('/api/validate-prototype', async (req, res) => {
  try {
    const { name } = req.query;

    if (!name || typeof name !== 'string') {
      return res.status(400).json({ valid: false, error: 'Name is required' });
    }

    if (!currentUsername) {
      return res.status(401).json({ valid: false, error: 'Not configured' });
    }

    const github = getGitHubOps();
    if (!github) {
      return res.status(401).json({ valid: false, error: 'Not configured' });
    }

    const branchName = GitOperations.createBranchName(currentUsername, name);
    const exists = await github.branchExists(branchName);

    res.json({
      valid: true,
      exists
    });
  } catch (error: any) {
    res.status(500).json({ valid: false, error: error.message });
  }
});

// API: Share prototype
app.post('/api/share', async (req, res) => {
  try {
    const { name, isUpdate } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Prototype name is required' });
    }

    const github = getGitHubOps();
    const git = getGitOps();

    if (!github || !git || !currentUsername || !repoInfo) {
      return res.status(401).json({ error: 'Not configured' });
    }

    // 1. Create/update prototype branch
    const { branchName, isUpdate: isActualUpdate } = await git.createPrototypeBranch(
      name,
      `Update ${name} prototype`
    );

    // 2. Create or update PR
    const prInfo = await github.createOrUpdatePR(branchName, name, currentUsername);

    // 3. Add prototype label if new
    if (prInfo.isNew) {
      await github.addLabelToPR(prInfo.number, 'prototype');
    }

    // 4. Construct preview URL
    const previewUrl = `https://${repoInfo.owner}.github.io/${repoInfo.repo}/${currentUsername}/${name}/`;

    res.json({
      success: true,
      prUrl: prInfo.url,
      prNumber: prInfo.number,
      branchName,
      previewUrl,
      isUpdate: isActualUpdate
    });
  } catch (error: any) {
    console.error('Share error:', error);
    res.status(500).json({ error: error.message });
  }
});

// API: Get deployment status
app.get('/api/deployment-status/:prNumber', async (req, res) => {
  try {
    const prNumber = parseInt(req.params.prNumber);

    if (isNaN(prNumber)) {
      return res.status(400).json({ error: 'Invalid PR number' });
    }

    const github = getGitHubOps();
    if (!github) {
      return res.status(401).json({ error: 'Not configured' });
    }

    const status = await github.getPRWorkflowStatus(prNumber);
    res.json(status);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// API: List all prototypes
app.get('/api/prototypes', async (_req, res) => {
  try {
    const prototypeOps = getPrototypeOps();
    if (!prototypeOps) {
      return res.status(401).json({ error: 'Not configured' });
    }

    const git = getGitOps();
    if (!git) {
      return res.status(401).json({ error: 'Not configured' });
    }

    const currentBranch = await git.getCurrentBranch();
    const prototypes = await prototypeOps.listPrototypes(currentBranch);
    const status = await git.getStatus();

    res.json({
      prototypes,
      currentBranch,
      isOnMainBranch: currentBranch === 'main',
      hasUncommittedChanges: !status.isClean()
    });
  } catch (error: any) {
    console.error('List prototypes error:', error);
    res.status(500).json({ error: error.message });
  }
});

// API: Create new prototype
app.post('/api/prototype/create', async (req, res) => {
  try {
    const { name, fromBranch, saveCurrentWork } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Prototype name is required' });
    }

    const prototypeOps = getPrototypeOps();
    if (!prototypeOps) {
      return res.status(401).json({ error: 'Not configured' });
    }

    const result = await prototypeOps.createPrototype({
      name,
      fromBranch,
      saveCurrentWork
    });

    res.json(result);
  } catch (error: any) {
    console.error('Create prototype error:', error);
    res.status(500).json({ error: error.message });
  }
});

// API: Switch prototype
app.post('/api/prototype/switch', async (req, res) => {
  try {
    const { targetBranch } = req.body;

    if (!targetBranch) {
      return res.status(400).json({ error: 'Target branch is required' });
    }

    const prototypeOps = getPrototypeOps();
    if (!prototypeOps) {
      return res.status(401).json({ error: 'Not configured' });
    }

    const result = await prototypeOps.switchPrototype(targetBranch);
    res.json(result);
  } catch (error: any) {
    console.error('Switch prototype error:', error);
    res.status(500).json({ error: error.message });
  }
});

// API: Rename prototype
app.post('/api/prototype/rename', async (req, res) => {
  try {
    const { oldName, newName } = req.body;

    if (!oldName || !newName) {
      return res.status(400).json({ error: 'Old and new names are required' });
    }

    const prototypeOps = getPrototypeOps();
    if (!prototypeOps) {
      return res.status(401).json({ error: 'Not configured' });
    }

    const result = await prototypeOps.renamePrototype({ oldName, newName });
    res.json(result);
  } catch (error: any) {
    console.error('Rename prototype error:', error);
    res.status(500).json({ error: error.message });
  }
});

// API: Delete prototype
app.delete('/api/prototype/:name', async (req, res) => {
  try {
    const { name } = req.params;
    const { deleteRemote } = req.query;

    if (!name) {
      return res.status(400).json({ error: 'Prototype name is required' });
    }

    const prototypeOps = getPrototypeOps();
    if (!prototypeOps) {
      return res.status(401).json({ error: 'Not configured' });
    }

    const result = await prototypeOps.deletePrototype({
      name,
      deleteRemote: deleteRemote === 'true'
    });

    res.json(result);
  } catch (error: any) {
    console.error('Delete prototype error:', error);
    res.status(500).json({ error: error.message });
  }
});

// API: Auto-save current work
app.post('/api/prototype/auto-save', async (_req, res) => {
  try {
    const git = getGitOps();
    if (!git) {
      return res.status(401).json({ error: 'Not configured' });
    }

    const result = await git.autoSaveWork();
    res.json({
      success: true,
      commitHash: result.commitHash,
      wasAmended: result.wasAmended
    });
  } catch (error: any) {
    console.error('Auto-save error:', error);
    res.status(500).json({ error: error.message });
  }
});

// API: Convert WIP commit to real commit
app.post('/api/prototype/commit-wip', async (req, res) => {
  try {
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'Commit message is required' });
    }

    const prototypeOps = getPrototypeOps();
    if (!prototypeOps) {
      return res.status(401).json({ error: 'Not configured' });
    }

    const result = await prototypeOps.convertWipCommit(message);
    res.json(result);
  } catch (error: any) {
    console.error('Convert WIP error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Helper function to strip ANSI escape codes
function stripAnsi(str: string): string {
  // eslint-disable-next-line no-control-regex
  return str.replace(/\u001b\[[0-9;]*[a-zA-Z]/g, '').replace(/\u001b\[[\d;]*[HJKmsu]/g, '');
}

// Helper function to parse MCP list output
function parseMcpListOutput(output: string, agent: 'claude' | 'cursor'): any[] {
  // Strip ANSI codes from output (cursor-agent uses them for formatting)
  const cleanOutput = stripAnsi(output);
  const lines = cleanOutput.split('\n').filter(line => line.trim() && line.includes(':'));
  
  return lines.map(line => {
    // Claude format: "name: details - ✓ Connected" or "name: details - ✗ Error"
    const claudeMatch = line.match(/^([^:]+):\s*(.+?)\s*-\s*([✓✗])\s*(\w+)/);
    if (claudeMatch) {
      const [, name, connection, statusIcon, statusText] = claudeMatch;
      return {
        name: name.trim(),
        connection: connection.trim(),
        connected: statusIcon === '✓',
        status: statusText.trim(),
        agent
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
        connected: statusText.toLowerCase() === 'ready' || statusText.toLowerCase().includes('connected'),
        status: statusText,
        agent
      };
    }
    
    return null;
  }).filter(Boolean);
}

// Helper function with enforced timeout that kills child processes
function execWithTimeout(command: string, timeoutMs: number): Promise<string> {
  return new Promise((resolve, reject) => {
    // Parse command respecting quotes
    const parts = command.match(/(?:[^\s"]+|"[^"]*")+/g) || [];
    const cmd = parts[0];
    if (!cmd) {
      reject(new Error('Invalid command'));
      return;
    }
    const args = parts.slice(1).map(arg => arg.replace(/^"|"$/g, '')); // Remove quotes
    
    const child: ChildProcess = spawn(cmd, args, {
      env: { 
        ...process.env, 
        HOME: process.env.HOME,
        PATH: `${process.env.HOME}/.local/bin:${process.env.PATH}`
      }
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
        reject(new Error(`Command failed with code ${code}: ${stderr || stdout}`));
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

// Helper function to get tools for an MCP server
async function getMcpServerTools(serverName: string, configuredServers: Map<string, any>): Promise<{ tools: any[]; healthy: boolean }> {
  // Method 1: Try cursor-agent first (works if Cursor is running and server is connected)
  try {
    const output = await execWithTimeout(`cursor-agent mcp list-tools "${serverName}"`, 3000);
    
    const cleanOutput = stripAnsi(output);
    const lines = cleanOutput.split('\n');
    
    // Find the tools list section and parse tools (handling multiline parameters)
    const tools: any[] = [];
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
            .map(p => p.trim())
            .filter(p => p.length > 0);
          
          currentTool = {
            name: name.trim(),
            parameters: params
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
            .map(p => p.trim())
            .filter(p => p.length > 0);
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
  } catch (cursorError: any) {
    console.log(`cursor-agent failed for ${serverName}, trying direct stdio connection...`);
  }

  // Method 2: Try claude mcp list for Claude Code compatibility
  try {
    const output = await execWithTimeout(`claude mcp inspect ${serverName} 2>/dev/null || echo ""`, 3000);
    
    // If we got output, try to parse it
    if (output.trim()) {
      // For now, just return empty as claude doesn't have a direct inspect command
      // The cursor-agent method above is the primary way to get tools
      console.log(`Claude Code inspection not yet implemented for ${serverName}`);
    }
  } catch (error: any) {
    console.log(`Claude MCP inspect failed for ${serverName}:`, error.message);
  }

  return { tools: [], healthy: false };
}

// API: Get MCP server status
app.get('/api/mcp-status', async (_req, res) => {
  try {
    // Helper to normalize server names for comparison
    const normalizeServerName = (name: string) => 
      name.toLowerCase().replace(/[\s_-]+/g, '');

    // Read ALL configured MCP servers to show even if disconnected
    const configuredServers = new Map<string, { name: string; scope: string; command?: string; args?: string[]; env?: any; type?: string }>();
    
    // Read from .mcp.json (Claude Code)
    try {
      const mcpConfigPath = path.join(__dirname, '..', '.mcp.json');
      const mcpConfig = JSON.parse(await fs.readFile(mcpConfigPath, 'utf-8'));
      if (mcpConfig.mcpServers) {
        Object.keys(mcpConfig.mcpServers).forEach(name => {
          const normalized = normalizeServerName(name);
          const config = mcpConfig.mcpServers[name];
          if (!configuredServers.has(normalized)) {
            configuredServers.set(normalized, { 
              name, 
              scope: 'project',
              type: config.type || 'stdio',
              command: config.command,
              args: config.args,
              env: config.env
            });
          }
        });
      }
    } catch {
      // .mcp.json doesn't exist - that's okay
    }
    
    // Read from .cursor/mcp.json (Cursor)
    try {
      const cursorMcpPath = path.join(__dirname, '..', '.cursor', 'mcp.json');
      const cursorMcpConfig = JSON.parse(await fs.readFile(cursorMcpPath, 'utf-8'));
      if (cursorMcpConfig.mcpServers) {
        Object.keys(cursorMcpConfig.mcpServers).forEach(name => {
          const normalized = normalizeServerName(name);
          const config = cursorMcpConfig.mcpServers[name];
          if (!configuredServers.has(normalized)) {
            configuredServers.set(normalized, { 
              name, 
              scope: 'project',
              type: config.url ? 'http' : 'stdio',
              command: config.command,
              args: config.args,
              env: config.env
            });
          }
        });
      }
    } catch {
      // .cursor/mcp.json doesn't exist - that's okay
    }

    const allServers: any[] = [];

    // Check Claude Code MCP servers
    try {
      const claudeOutput = await execWithTimeout('claude mcp list', 3000);
      const claudeServers = parseMcpListOutput(claudeOutput, 'claude');
      allServers.push(...claudeServers);
    } catch (error: any) {
      console.log('Claude MCP check skipped:', error.message);
    }

    // Check Cursor MCP servers
    try {
      const cursorOutput = await execWithTimeout('cursor-agent mcp list', 3000);
      const cursorServers = parseMcpListOutput(cursorOutput, 'cursor');
      allServers.push(...cursorServers);
    } catch (error: any) {
      // cursor-agent may fail if Cursor isn't running or can't reach MCP servers
      console.log('Cursor MCP check skipped:', error.message);
    }

    // Start with all configured servers (even if disconnected)
    const serverMap = new Map<string, any>();
    
    // Initialize with configured servers
    configuredServers.forEach((config, normalized) => {
      serverMap.set(normalized, {
        name: config.name,
        connection: 'Configured',
        connected: false,
        status: 'Not connected',
        scope: config.scope,
        agents: []
      });
    });
    
    // Update with connection status from CLI outputs
    for (const server of allServers) {
      if (!server.connected) continue; // Only process connected servers
      
      const normalized = normalizeServerName(server.name);
      const existing = serverMap.get(normalized);
      
      if (existing) {
        // Update existing server with connection info
        existing.connection = server.connection;
        existing.connected = true;
        existing.status = server.status;
        existing.agents.push(server.agent);
      } else {
        // Server not in config files but detected by CLI (global server)
        serverMap.set(normalized, {
          name: server.name,
          connection: server.connection,
          connected: true,
          status: server.status,
          scope: 'global',
          agents: [server.agent]
        });
      }
    }

    const servers = Array.from(serverMap.values());

    // Fetch tools for each connected server
    const serversWithTools = await Promise.all(
      servers.map(async (server) => {
        if (server.connected) {
          const { tools, healthy } = await getMcpServerTools(server.name, configuredServers);
          return { 
            ...server, 
            tools,
            healthy  // true = actively connected, false = registered but failing
          };
        }
        return { ...server, tools: [], healthy: false };
      })
    );

    res.json({ servers: serversWithTools });
  } catch (error: any) {
    console.error('MCP status check failed:', error.message);
    // Return empty array if command fails
    res.json({ servers: [] });
  }
});

const PORT = parseInt(process.env.API_PORT || "3200", 10);
const server = app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  if (currentToken) {
    console.log('✓ GitHub token loaded from environment');
  } else {
    console.log('⚠ No GitHub token configured. Use the overlay to set up.');
  }
});

// Graceful shutdown handling for tsx watch mode
const gracefulShutdown = () => {
  console.log('\nShutting down gracefully...');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
  
  // Force close after 3 seconds if graceful shutdown fails
  setTimeout(() => {
    console.log('Forcing shutdown...');
    process.exit(0);
  }, 3000);
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);
process.on('SIGHUP', gracefulShutdown);
