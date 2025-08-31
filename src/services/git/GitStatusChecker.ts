import { simpleGit, SimpleGit } from 'simple-git';

/**
 * Handles git repository status checks and provides git instance
 */
export class GitStatusChecker {
  private git: SimpleGit | undefined;

  async isGitRepository(workspaceRoot: string): Promise<boolean> {
    try {
      this.git = simpleGit(workspaceRoot);
      await this.git.status();
      return true;
    } catch (error) {
      return false;
    }
  }

  async hasUncommittedChanges(workspaceRoot: string): Promise<boolean> {
    if (!this.git) {
      this.git = simpleGit(workspaceRoot);
    }

    try {
      const status = await this.git.status();
      return (
        status.files.length > 0 ||
        status.staged.length > 0 ||
        status.modified.length > 0 ||
        status.not_added.length > 0 ||
        status.deleted.length > 0
      );
    } catch (error) {
      console.error('Error checking uncommitted changes:', error);
      return false;
    }
  }

  async getUncommittedFilesCount(workspaceRoot: string): Promise<number> {
    if (!this.git) {
      this.git = simpleGit(workspaceRoot);
    }

    try {
      const status = await this.git.status();
      // Count unique files across all status categories
      const allFiles = new Set([
        ...status.files.map(f => f.path),
        ...status.staged,
        ...status.modified,
        ...status.not_added,
        ...status.deleted,
      ]);
      return allFiles.size;
    } catch (error) {
      console.error('Error getting uncommitted files count:', error);
      return 0;
    }
  }

  getGit(workspaceRoot: string): SimpleGit {
    if (!this.git) {
      this.git = simpleGit(workspaceRoot);
    }
    return this.git;
  }
}
