import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { GitOperations, getRepoInfo } from './git.js';
import { GitHubOperations } from './github.js';

dotenv.config({ path: '.env.local' });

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

    const github = new GitHubOperations({
      token,
      owner: repoInfo.owner,
      repo: repoInfo.repo
    });

    const validation = await github.validateToken();
    
    if (!validation.valid) {
      return res.json(validation);
    }

    // Also check repo access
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

    // Save to .env.local
    const envContent = `GITHUB_TOKEN=${token}\n`;
    await fs.writeFile(envPath, envContent, { mode: 0o600 });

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

const PORT = parseInt(process.env.API_PORT || "3200", 10);
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  if (currentToken) {
    console.log('✓ GitHub token loaded from environment');
  } else {
    console.log('⚠ No GitHub token configured. Use the overlay to set up.');
  }
});
