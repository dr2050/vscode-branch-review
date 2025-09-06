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
      diff: FileDiff[]
    ) => Promise<void>
  ) {}

  async handleRefreshDiff(): Promise<void> {
    const currentBranch = await this.gitBranchManager.getCurrentBranch(this.workspaceRoot);
    const baseBranch = this.reviewPanel.getCurrentBaseBranch();

    const diff = await this.gitDiffExecutor.generateDiffFromBranch(this.workspaceRoot, baseBranch);

    this.updateCurrentDiff(diff);
    await this.loadReviewContent(currentBranch, baseBranch, diff);
  }

  async handleChangeBranch(data: any): Promise<void> {
    const { baseBranch } = data;

    if (!baseBranch) {
      const context = ErrorHandler.createContext('DiffMessageHandler', 'handleChangeBranch', {
        data,
      });
      ErrorHandler.handleError(
        new Error(
          `No base branch specified in changeBranch message. Received data: ${JSON.stringify(data)}`
        ),
        context,
        true
      );
      return;
    }

    const currentBranch = await this.gitBranchManager.getCurrentBranch(this.workspaceRoot);

    // Check for same branch comparison to prevent infinite loading
    if (baseBranch === currentBranch) {
      this.reviewPanel.showError(
        `Cannot compare ${currentBranch} with itself. Please select a different base branch or switch to a feature branch.`
      );
      return;
    }

    const diff = await this.gitDiffExecutor.generateDiffFromBranch(this.workspaceRoot, baseBranch);
    this.updateCurrentDiff(diff);
    await this.loadReviewContent(currentBranch, baseBranch, diff);
  }
}
