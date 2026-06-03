import { simpleGit, SimpleGit } from 'simple-git';
import { MAIN_BRANCH_NAMES } from '../constants';

export interface GitCommitReference {
  hash: string;
  shortHash: string;
  subject: string;
}

/**
 * Handles git branch operations - getting current, main, and all branches
 */
export class GitBranchManager {
  private git: SimpleGit | undefined;

  async getCurrentBranch(workspaceRoot: string): Promise<string> {
    if (!this.git) {
      this.git = simpleGit(workspaceRoot);
    }

    const status = await this.git.status();
    return status.current || 'HEAD';
  }

  async getDefaultBranch(workspaceRoot: string): Promise<string> {
    if (!this.git) {
      this.git = simpleGit(workspaceRoot);
    }

    try {
      // Method 1: Try to get the default branch from git config
      try {
        const defaultBranch = await this.git.raw(['symbolic-ref', 'refs/remotes/origin/HEAD']);
        if (defaultBranch) {
          const branchName = defaultBranch.trim().replace('refs/remotes/origin/', '');
          return branchName;
        }
      } catch (e) {}

      // Method 2: Check both local and remote branches for common names
      const [localBranches, remoteBranches] = await Promise.all([
        this.git.branch(['-l']).catch(() => ({ all: [] })),
        this.git.branch(['-r']).catch(() => ({ all: [] })),
      ]);

      const allBranches = [
        ...localBranches.all,
        ...remoteBranches.all.map(branch => branch.replace('origin/', '')),
      ];

      // Check for common main branch names in order of preference
      for (const mainBranchName of MAIN_BRANCH_NAMES) {
        if (allBranches.includes(mainBranchName)) {
          return mainBranchName;
        }
      }

      // Fallback: return the first branch or 'main'
      return allBranches.length > 0 ? allBranches[0] : 'main';
    } catch (error) {
      console.error('Error getting default branch:', error);
      return 'main'; // Safe fallback
    }
  }

  async getMainBranch(workspaceRoot: string): Promise<string> {
    // Delegate to getDefaultBranch for consistency
    return this.getDefaultBranch(workspaceRoot);
  }

  async getAllBranches(workspaceRoot: string): Promise<string[]> {
    if (!this.git) {
      this.git = simpleGit(workspaceRoot);
    }

    try {
      const branches = await this.git.branch(['-a']);
      return branches.all
        .filter(branch => !branch.startsWith('remotes/origin/HEAD'))
        .map(branch => {
          // Clean up branch names
          return branch
            .replace('remotes/origin/', '')
            .replace(/^\*\s*/, '') // Remove current branch indicator
            .trim();
        })
        .filter((branch, index, array) => array.indexOf(branch) === index); // Remove duplicates
    } catch (error) {
      console.error('Error getting all branches:', error);
      return [];
    }
  }

  async getCurrentBranchCommits(workspaceRoot: string): Promise<GitCommitReference[]> {
    if (!this.git) {
      this.git = simpleGit(workspaceRoot);
    }

    try {
      const logOutput = await this.git.raw(['log', 'HEAD', '--format=%H%x01%h%x01%s']);
      return logOutput
        .split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0)
        .map(line => {
          const [hash, shortHash, ...subjectParts] = line.split('\x01');
          return {
            hash,
            shortHash,
            subject: subjectParts.join('\x01'),
          };
        })
        .filter(commit => commit.hash && commit.shortHash);
    } catch (error) {
      console.error('Error getting current branch commits:', error);
      return [];
    }
  }

  async isCommitInCurrentBranchHistory(workspaceRoot: string, commitHash: string): Promise<boolean> {
    if (!this.git) {
      this.git = simpleGit(workspaceRoot);
    }

    if (!commitHash || commitHash.trim() === '') {
      return false;
    }

    if (!/^[0-9a-fA-F]{7,40}$/.test(commitHash.trim())) {
      return false;
    }

    try {
      await this.git.raw(['merge-base', '--is-ancestor', commitHash, 'HEAD']);
      return true;
    } catch {
      return false;
    }
  }

  async getCommonAncestor(workspaceRoot: string, baseBranch: string): Promise<string> {
    if (!this.git) {
      this.git = simpleGit(workspaceRoot);
    }

    try {
      const currentBranch = await this.getCurrentBranch(workspaceRoot);

      // Handle edge case: if baseBranch is the same as current branch, use HEAD~1 or fallback
      if (baseBranch === currentBranch) {
        return baseBranch;
      }

      const ancestor = await this.git.raw(['merge-base', baseBranch, currentBranch]);
      const ancestorHash = ancestor.trim();

      // Validate that we got a valid hash
      if (!ancestorHash || ancestorHash.length === 0) {
        console.warn(
          `Empty common ancestor between ${baseBranch} and ${currentBranch}, falling back to baseBranch`
        );
        return baseBranch;
      }

      return ancestorHash;
    } catch (error) {
      console.error('Error getting common ancestor:', error);
      // Fallback to baseBranch if merge-base fails
      console.warn(`Falling back to direct branch comparison: ${baseBranch}`);
      return baseBranch;
    }
  }
}
