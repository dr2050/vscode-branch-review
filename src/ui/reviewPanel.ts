import * as vscode from 'vscode';
import { GitBranchManager, GitDiffExecutor, GitStatusChecker, FileDiff } from '../services';
import { CommentStorage } from '../services';
import { WEBVIEW_COMMANDS } from '../services/constants';
import { WebviewRenderer, WebviewData } from './WebviewRenderer';
import { MessageHandler } from './MessageHandler';
import { PanelLifecycleManager, ReviewStateManager, ReviewLoadingManager } from './managers';

/**
 * Coordinates the review panel by orchestrating specialized managers
 * Focused on high-level coordination rather than implementation details
 */
export class ReviewPanel {
  private messageHandler: MessageHandler;
  private renderer: WebviewRenderer | undefined;
  private panelManager: PanelLifecycleManager;
  private stateManager: ReviewStateManager;
  private loadingManager: ReviewLoadingManager;

  constructor(
    private context: vscode.ExtensionContext,
    private gitBranchManager: GitBranchManager,
    private gitDiffExecutor: GitDiffExecutor,
    private gitStatusChecker: GitStatusChecker,
    private commentStorage: CommentStorage,
    private workspaceRoot: string
  ) {
    // Initialize specialized managers
    this.stateManager = new ReviewStateManager();
    this.panelManager = new PanelLifecycleManager(
      context,
      async message => await this.messageHandler.handleMessage(message)
    );
    this.loadingManager = new ReviewLoadingManager(this.panelManager);

    // Initialize message handler with manager-based callbacks
    this.messageHandler = new MessageHandler(
      gitBranchManager,
      gitDiffExecutor,
      commentStorage,
      this,
      workspaceRoot,
      diff => this.stateManager.setCurrentDiff(diff),
      (currentBranch, baseBranch, diff) => this.loadReviewContent(currentBranch, baseBranch, diff),
      () => this.stateManager.getCurrentDiff()
    );
  }

  getCurrentBaseBranch(): string {
    return this.stateManager.getCurrentBaseBranch();
  }

  // Delegate panel management to PanelLifecycleManager
  createPanel(): vscode.WebviewPanel {
    return this.panelManager.createPanel();
  }

  getPanel(): vscode.WebviewPanel | undefined {
    return this.panelManager.getPanel();
  }

  dispose(): void {
    this.panelManager.dispose();
  }

  postMessage(message: any): void {
    this.panelManager.postMessage(message);
  }

  showError(message: string): void {
    this.loadingManager.showError(message);
  }

  updateLoadingStatus(message: string): void {
    this.loadingManager.updateLoadingStatus(message);
  }

  hideLoading(): void {
    this.loadingManager.hideLoading();
  }

  async showReview(currentBranch: string, baseBranch: string, diff: FileDiff[]) {
    // Update state
    this.stateManager.setCurrentDiff(diff);
    this.stateManager.setCurrentBaseBranch(baseBranch);

    // Show panel with loading state immediately
    this.loadingManager.showLoadingPanel(currentBranch, baseBranch);

    // Then load the actual content
    await this.loadReviewContent(currentBranch, baseBranch, diff);
  }

  async showReviewWithLoading(currentBranch: string) {
    try {
      // Get main branch and current diff
      this.loadingManager.updateLoadingStatus('Detecting main branch...');
      const mainBranch = await this.gitBranchManager.getMainBranch(this.workspaceRoot);
      this.stateManager.setCurrentBaseBranch(mainBranch);

      // Show loading panel immediately
      this.loadingManager.showLoadingPanel(currentBranch, mainBranch);

      // Check for basic error conditions
      if (currentBranch === mainBranch) {
        this.loadingManager.showError(
          `You are already on the main branch (${mainBranch}). Please switch to a feature branch to start a review.`
        );
        return;
      }

      // Get diff for comparison
      this.loadingManager.updateLoadingStatus('Getting diff...');
      const diff = await this.gitDiffExecutor.generateDiffFromMain(this.workspaceRoot);

      if (diff.length === 0) {
        this.loadingManager.showError(
          'No differences found between current branch and main branch'
        );
        return;
      }

      // Set the diff and load content
      this.stateManager.setCurrentDiff(diff);
      await this.loadReviewContent(currentBranch, mainBranch, diff);
    } catch (error) {
      this.loadingManager.showError(`Failed to load review: ${error}`);
    }
  }

  private async loadReviewContent(currentBranch: string, baseBranch: string, diff: FileDiff[]) {
    try {
      this.loadingManager.updateLoadingStatus('Rendering diff...');

      // CRITICAL FIX: Update the current base branch to maintain dropdown selection
      // This ensures that when refresh is clicked, it uses the user-selected branch
      // instead of reverting to the default main branch
      this.stateManager.setCurrentBaseBranch(baseBranch);

      // Get all branches for branch selector
      const allBranches = await this.gitBranchManager.getAllBranches(this.workspaceRoot);

      // Check for uncommitted changes to provide better description
      const hasUncommittedChanges = await this.gitStatusChecker.hasUncommittedChanges(
        this.workspaceRoot
      );
      const uncommittedFilesCount = hasUncommittedChanges
        ? await this.gitStatusChecker.getUncommittedFilesCount(this.workspaceRoot)
        : 0;

      // Calculate diff stats using state manager
      const diffStats = this.stateManager.calculateDiffStats();

      // Prepare webview data
      const webviewData: WebviewData = {
        diff,
        currentBranch,
        baseBranch,
        allBranches,
        diffStats,
        hasUncommittedChanges,
        uncommittedFilesCount,
        warningMessage: this.stateManager.getCurrentWarningMessage(),
      };

      // Render the content
      const panel = this.panelManager.getPanel();
      if (panel) {
        // Initialize renderer if needed
        if (!this.renderer) {
          this.renderer = new WebviewRenderer(panel, this.context);
        }
        this.panelManager.setHtml(this.renderer.renderWebviewHtml(webviewData));
      }

      // Load comments after rendering
      await this.loadComments();

      this.loadingManager.hideLoading();
    } catch (error) {
      this.loadingManager.showError(`Failed to load review content: ${error}`);
    }
  }

  private async loadComments() {
    const comments = this.commentStorage.getValidCommentsForDiff(
      this.stateManager.getCurrentDiff()
    );
    this.panelManager.postMessage({
      command: WEBVIEW_COMMANDS.COMMENTS_UPDATED,
      comments,
    });
  }
}
