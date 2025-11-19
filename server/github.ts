import { Octokit } from 'octokit';

export interface GitHubConfig {
  token: string;
  owner: string;
  repo: string;
}

export interface PRInfo {
  number: number;
  url: string;
  title: string;
  state: string;
}

export class GitHubOperations {
  private octokit: Octokit;
  private config: GitHubConfig;

  constructor(config: GitHubConfig) {
    this.config = config;
    this.octokit = new Octokit({ auth: config.token });
  }

  /**
   * Validate a token and get authenticated user (static method)
   */
  static async validateToken(token: string): Promise<{ valid: boolean; username?: string; error?: string }> {
    try {
      const octokit = new Octokit({ auth: token });
      const { data } = await octokit.rest.users.getAuthenticated();
      return {
        valid: true,
        username: data.login
      };
    } catch (error: any) {
      return {
        valid: false,
        error: error.message || 'Invalid token'
      };
    }
  }

  /**
   * Get authenticated user info
   */
  async getUser(): Promise<{ username: string; name: string }> {
    const { data } = await this.octokit.rest.users.getAuthenticated();
    return {
      username: data.login,
      name: data.name || data.login
    };
  }

  /**
   * Check if repository is accessible
   */
  async checkRepoAccess(): Promise<boolean> {
    try {
      await this.octokit.rest.repos.get({
        owner: this.config.owner,
        repo: this.config.repo
      });
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Check if a branch exists
   */
  async branchExists(branchName: string): Promise<boolean> {
    try {
      await this.octokit.rest.repos.getBranch({
        owner: this.config.owner,
        repo: this.config.repo,
        branch: branchName
      });
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Find existing PR for a branch
   */
  async findPRForBranch(branchName: string): Promise<PRInfo | null> {
    try {
      const { data: prs } = await this.octokit.rest.pulls.list({
        owner: this.config.owner,
        repo: this.config.repo,
        head: `${this.config.owner}:${branchName}`,
        state: 'open'
      });

      if (prs.length === 0) return null;

      const pr = prs[0];
      return {
        number: pr.number,
        url: pr.html_url,
        title: pr.title,
        state: pr.state
      };
    } catch (error) {
      console.error('Error finding PR:', error);
      return null;
    }
  }

  /**
   * Create a new PR
   */
  async createPR(
    branchName: string,
    title: string,
    body: string
  ): Promise<PRInfo> {
    try {
      const { data: pr } = await this.octokit.rest.pulls.create({
        owner: this.config.owner,
        repo: this.config.repo,
        head: branchName,
        base: 'main',
        title,
        body
      });

      return {
        number: pr.number,
        url: pr.html_url,
        title: pr.title,
        state: pr.state
      };
    } catch (error: any) {
      throw new Error(`Failed to create PR: ${error.message}`);
    }
  }

  /**
   * Update an existing PR
   */
  async updatePR(
    prNumber: number,
    title?: string,
    body?: string
  ): Promise<PRInfo> {
    try {
      const { data: pr } = await this.octokit.rest.pulls.update({
        owner: this.config.owner,
        repo: this.config.repo,
        pull_number: prNumber,
        ...(title && { title }),
        ...(body && { body })
      });

      return {
        number: pr.number,
        url: pr.html_url,
        title: pr.title,
        state: pr.state
      };
    } catch (error: any) {
      throw new Error(`Failed to update PR: ${error.message}`);
    }
  }

  /**
   * Create or update a PR for prototype
   */
  async createOrUpdatePR(
    branchName: string,
    prototypeName: string,
    username: string
  ): Promise<PRInfo & { isNew: boolean }> {
    // Check if PR already exists
    const existingPR = await this.findPRForBranch(branchName);

    const title = `[Prototype] ${prototypeName} by ${username}`;
    const body = `
## Prototype: ${prototypeName}

**Author:** @${username}  
**Branch:** \`${branchName}\`

This is an auto-generated PR for prototype sharing.

### Preview URL
Once deployed, the prototype will be available at:
\`\`\`
https://${this.config.owner}.github.io/${this.config.repo}/${username}/${prototypeName}/
\`\`\`

---
*This PR is managed by the Prototype Tool. Do not merge to main.*
    `.trim();

    if (existingPR) {
      // Update existing PR
      const updated = await this.updatePR(existingPR.number, title, body);
      return { ...updated, isNew: false };
    } else {
      // Create new PR
      const created = await this.createPR(branchName, title, body);
      return { ...created, isNew: true };
    }
  }

  /**
   * Get workflow runs for a PR
   */
  async getPRWorkflowStatus(prNumber: number): Promise<{
    status: 'pending' | 'building' | 'success' | 'failure';
    url?: string;
  }> {
    try {
      // Get the PR to find the head SHA
      const { data: pr } = await this.octokit.rest.pulls.get({
        owner: this.config.owner,
        repo: this.config.repo,
        pull_number: prNumber
      });

      // Get workflow runs for this SHA
      const { data: runs } = await this.octokit.rest.actions.listWorkflowRunsForRepo({
        owner: this.config.owner,
        repo: this.config.repo,
        per_page: 10
      });

      // Find runs for this PR's head SHA
      const prRuns = runs.workflow_runs.filter(run => run.head_sha === pr.head.sha);

      if (prRuns.length === 0) {
        return { status: 'pending' };
      }

      // Get the most recent run
      const latestRun = prRuns[0];

      if (latestRun.status === 'completed') {
        if (latestRun.conclusion === 'success') {
          // Construct preview URL
          const match = pr.head.ref.match(/^(.+?)__(.+)$/);
          if (match) {
            const [, username, prototypeName] = match;
            const url = `https://${this.config.owner}.github.io/${this.config.repo}/${username}/${prototypeName}/`;
            return { status: 'success', url };
          }
          return { status: 'success' };
        } else {
          return { status: 'failure' };
        }
      } else {
        return { status: 'building' };
      }
    } catch (error) {
      console.error('Error getting workflow status:', error);
      return { status: 'pending' };
    }
  }

  /**
   * Add a label to PR
   */
  async addLabelToPR(prNumber: number, label: string): Promise<void> {
    try {
      await this.octokit.rest.issues.addLabels({
        owner: this.config.owner,
        repo: this.config.repo,
        issue_number: prNumber,
        labels: [label]
      });
    } catch (error) {
      console.error('Error adding label:', error);
    }
  }

  /**
   * Close a PR
   */
  async closePR(prNumber: number): Promise<void> {
    try {
      await this.octokit.rest.pulls.update({
        owner: this.config.owner,
        repo: this.config.repo,
        pull_number: prNumber,
        state: 'closed'
      });
    } catch (error: any) {
      throw new Error(`Failed to close PR: ${error.message}`);
    }
  }
}
