import * as vscode from 'vscode';
import { GitBranchManager, GitStatusChecker, GitDiffExecutor, CommentStorage } from '../services';
import { ReviewPanel } from '../ui/ReviewPanel';
import { CommandHelper } from './CommandHelper';

export async function createStartReviewCommand(
  context: vscode.ExtensionContext,
  gitStatusChecker: GitStatusChecker,
  gitBranchManager: GitBranchManager,
  gitDiffExecutor: GitDiffExecutor,
  commentStorage: CommentStorage,
  getCurrentReviewPanel: () => ReviewPanel | undefined,
  setCurrentReviewPanel: (panel: ReviewPanel | undefined) => void
): Promise<vscode.Disposable> {
  return CommandHelper.createCommand('branchReview.startReview', async () => {
    const workspaceRoot = await CommandHelper.validateWorkspace();
    if (!workspaceRoot) return;

    // Check if we're in a git repository
    const isGitRepo = await gitStatusChecker.isGitRepository(workspaceRoot);
    if (!isGitRepo) {
      CommandHelper.showError('Current workspace is not a git repository');
      return;
    }

    // Do minimal checks first, then show panel immediately
    const currentBranch = await gitBranchManager.getCurrentBranch(workspaceRoot);

    // Create and show review panel immediately with loading state
    const reviewPanel = new ReviewPanel(
      context,
      gitBranchManager,
      gitDiffExecutor,
      gitStatusChecker,
      commentStorage,
      workspaceRoot
    );
    setCurrentReviewPanel(reviewPanel);

    // Show panel immediately, then do heavy operations in background
    await reviewPanel.showReviewWithLoading(currentBranch);
  });
}
