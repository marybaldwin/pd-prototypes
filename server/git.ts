import simpleGit, { SimpleGit } from 'simple-git';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');

export interface GitConfig {
  token: string;
  username: string;
  repoOwner: string;
  repoName: string;
}

export class GitOperations {
  private git: SimpleGit;
  private config: GitConfig;

  constructor(config: GitConfig) {
    this.config = config;
    this.git = simpleGit(repoRoot);
  }

  /**
   * Get the HTTPS URL with embedded token for authentication
   */
  private getAuthenticatedUrl(): string {
    const { token, repoOwner, repoName } = this.config;
    return `https://${token}@github.com/${repoOwner}/${repoName}.git`;
  }

  /**
   * Create branch name from username and prototype name
   */
  static createBranchName(username: string, prototypeName: string): string {
    return `${username}__${prototypeName}`;
  }

  /**
   * Check if a branch exists locally or remotely
   */
  async branchExists(branchName: string): Promise<boolean> {
    try {
      const branches = await this.git.branch();
      return branches.all.includes(branchName) || branches.all.includes(`remotes/origin/${branchName}`);
    } catch (error) {
      console.error('Error checking branch existence:', error);
      return false;
    }
  }

  /**
   * Create and checkout a new branch, or checkout existing one
   */
  async createOrCheckoutBranch(branchName: string): Promise<{ isNew: boolean }> {
    try {
      // Ensure we're on main and up to date
      await this.git.checkout('main');
      await this.git.pull('origin', 'main');

      const exists = await this.branchExists(branchName);

      if (exists) {
        // Checkout existing branch
        await this.git.checkout(branchName);
        // Merge latest from main
        await this.git.merge(['main']);
        return { isNew: false };
      } else {
        // Create new branch
        await this.git.checkoutLocalBranch(branchName);
        return { isNew: true };
      }
    } catch (error) {
      throw new Error(`Failed to create/checkout branch: ${error}`);
    }
  }

  /**
   * Build the prototype (run vite build)
   */
  async buildPrototype(): Promise<void> {
    // Note: In real implementation, you'd use child_process to run npm run build
    // For now, we assume the build is handled separately or the dist is already ready
    console.log('Build step would run here - ensure dist/ is ready');
  }

  /**
   * Commit all changes
   */
  async commitChanges(message: string): Promise<void> {
    try {
      await this.git.add('.');
      await this.git.commit(message);
    } catch (error) {
      throw new Error(`Failed to commit changes: ${error}`);
    }
  }

  /**
   * Push branch to remote
   */
  async pushBranch(branchName: string, force: boolean = false): Promise<void> {
    try {
      const remoteUrl = this.getAuthenticatedUrl();
      
      // Set the remote URL with token
      await this.git.removeRemote('prototype-origin').catch(() => {
        // Ignore error if remote doesn't exist
      });
      await this.git.addRemote('prototype-origin', remoteUrl);

      // Push to origin
      const pushOptions = force ? ['-f'] : [];
      await this.git.push('prototype-origin', branchName, pushOptions);

      // Clean up the authenticated remote
      await this.git.removeRemote('prototype-origin').catch(() => {});
    } catch (error) {
      throw new Error(`Failed to push branch: ${error}`);
    }
  }

  /**
   * Get current git status
   */
  async getStatus() {
    return this.git.status();
  }

  /**
   * Get current branch name
   */
  async getCurrentBranch(): Promise<string> {
    const status = await this.git.status();
    return status.current || 'unknown';
  }

  /**
   * Check if the last commit is a WIP commit
   */
  async hasWipCommit(branchName?: string): Promise<boolean> {
    try {
      const args = branchName ? ['-1', '--format=%s', branchName] : ['-1', '--format=%s'];
      const log = await this.git.log(args);
      return log.latest?.message === '[WIP] Auto-save';
    } catch (error) {
      return false;
    }
  }

  /**
   * Auto-save current work as a WIP commit (create or amend)
   */
  async autoSaveWork(): Promise<{ commitHash: string | null; wasAmended: boolean }> {
    try {
      const status = await this.git.status();
      
      // Nothing to save
      if (status.isClean()) {
        return { commitHash: null, wasAmended: false };
      }

      // Check if last commit is WIP
      const hasWip = await this.hasWipCommit();

      // Stage all changes
      await this.git.add('.');

      if (hasWip) {
        // Amend existing WIP commit
        await this.git.commit(['--amend', '--no-edit']);
        const hash = await this.git.revparse('HEAD');
        return { commitHash: hash, wasAmended: true };
      } else {
        // Create new WIP commit
        await this.git.commit('[WIP] Auto-save');
        const hash = await this.git.revparse('HEAD');
        return { commitHash: hash, wasAmended: false };
      }
    } catch (error) {
      console.error('Auto-save failed:', error);
      throw new Error(`Failed to auto-save: ${error}`);
    }
  }

  /**
   * Convert WIP commit to a real commit with user message
   */
  async convertWipCommit(message: string): Promise<{ commitHash: string }> {
    try {
      const hasWip = await this.hasWipCommit();

      if (!hasWip) {
        throw new Error('No WIP commit to convert');
      }

      await this.git.commit(['--amend', '-m', message]);
      const hash = await this.git.revparse('HEAD');

      return { commitHash: hash };
    } catch (error) {
      throw new Error(`Failed to convert WIP commit: ${error}`);
    }
  }

  /**
   * Get SimpleGit instance for direct access
   */
  getGit(): SimpleGit {
    return this.git;
  }

  /**
   * Full workflow: create/update prototype branch
   */
  async createPrototypeBranch(
    prototypeName: string,
    commitMessage?: string
  ): Promise<{ branchName: string; isUpdate: boolean }> {
    const branchName = GitOperations.createBranchName(this.config.username, prototypeName);
    
    // Create or checkout branch
    const { isNew } = await this.createOrCheckoutBranch(branchName);

    // Commit changes
    const message = commitMessage || `Update ${prototypeName} prototype`;
    await this.commitChanges(message);

    // Push to remote
    await this.pushBranch(branchName, !isNew);

    return {
      branchName,
      isUpdate: !isNew
    };
  }
}

/**
 * Parse GitHub repository URL from git remote
 */
export async function getRepoInfo(): Promise<{ owner: string; repo: string } | null> {
  try {
    const git = simpleGit(repoRoot);
    const remotes = await git.getRemotes(true);
    const origin = remotes.find(r => r.name === 'origin');
    
    if (!origin?.refs.fetch) return null;

    // Parse GitHub URL (supports both HTTPS and SSH)
    const match = origin.refs.fetch.match(/github\.com[:/]([^/]+)\/(.+?)(\.git)?$/);
    if (!match) return null;

    return {
      owner: match[1],
      repo: match[2]
    };
  } catch (error) {
    console.error('Failed to get repo info:', error);
    return null;
  }
}
