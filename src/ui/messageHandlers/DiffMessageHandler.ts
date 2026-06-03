import { GitBranchManager, GitDiffExecutor, FileDiff } from '../../services';
import { ErrorHandler } from '../../shared';

/**
 * Handles diff-related webview messages
 * Focused on diff refresh and branch changes
 */
export class DiffMessageHandler {
  constructor(
    private gitBranchManager: GitBranchManager,
    private gitDiffExecutor: GitDiffExecutor,
    private workspaceRoot: string,
    private reviewPanel: any, // ReviewPanel - avoiding circular dependency
    private updateCurrentDiff: (diff: FileDiff[]) => void,
    private loadReviewContent: (
      currentBranch: string,
      baseBranch: string,
      diff: FileDiff[],
      compareType?: 'branch' | 'commit'
    ) => Promise<void>
  ) {}

  async handleRefreshDiff(): Promise<void> {
    await this.reviewPanel.refreshDiff();
  }

  async handleChangeBranch(data: any): Promise<void> {
    const { baseBranch, compareType, commitHash } = data;
    const selectedCompareType: 'branch' | 'commit' = compareType === 'commit' ? 'commit' : 'branch';
    const selectedBase = selectedCompareType === 'commit' ? commitHash : baseBranch;

    if (!selectedBase) {
      const context = ErrorHandler.createContext('DiffMessageHandler', 'handleChangeBranch', {
        data,
      });
      ErrorHandler.handleError(
        new Error(
          `No compare target specified in changeBranch message. Received data: ${JSON.stringify(data)}`
        ),
        context,
        true
      );
      return;
    }

    const currentBranch = await this.gitBranchManager.getCurrentBranch(this.workspaceRoot);

    if (selectedCompareType === 'commit') {
      const isCurrentBranchCommit = await this.gitBranchManager.isCommitInCurrentBranchHistory(
        this.workspaceRoot,
        selectedBase
      );

      if (!isCurrentBranchCommit) {
        this.reviewPanel.showError(
          `Cannot compare against commit ${selectedBase}. Please select a commit from the current branch history.`
        );
        return;
      }

      const diff = await this.gitDiffExecutor.generateDiffFromCommitToHead(
        this.workspaceRoot,
        selectedBase
      );
      this.updateCurrentDiff(diff);
      await this.loadReviewContent(currentBranch, selectedBase, diff, 'commit');
      return;
    }

    // Check for same branch comparison to prevent infinite loading
    if (selectedBase === currentBranch) {
      this.reviewPanel.showError(
        `Cannot compare ${currentBranch} with itself. Please select a different base branch or switch to a feature branch.`
      );
      return;
    }

    const diff = await this.gitDiffExecutor.generateDiffFromBranch(this.workspaceRoot, selectedBase);
    this.updateCurrentDiff(diff);
    await this.loadReviewContent(currentBranch, selectedBase, diff, 'branch');
  }
}
