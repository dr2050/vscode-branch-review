import { GitStatusChecker } from './GitStatusChecker';

/**
 * Detects untracked files in the git repository
 * Focused on finding files that are not yet tracked by git
 */
export class UnTrackedFileDetector {
  constructor(private gitStatusChecker: GitStatusChecker) {}

  /**
   * Get list of untracked files from git status
   */
  async getUntrackedFiles(workspaceRoot: string): Promise<string[]> {
    const git = this.gitStatusChecker.getGit(workspaceRoot);
    const status = await git.status();
    return status.not_added;
  }
}
