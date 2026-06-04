import * as vscode from 'vscode';
import { GitBranchManager, GitDiffExecutor, GitStatusChecker, FileDiff } from '../services';
import { CommentStorage } from '../services';
import { WEBVIEW_COMMANDS } from '../services/constants';
import { WebviewRenderer, WebviewData } from './WebviewRenderer';
import { MessageHandler } from './MessageHandler';
import { PanelLifecycleManager, ReviewStateManager, ReviewLoadingManager } from './managers';
import { commentTemplate } from './templates/UITemplates';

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
    this.stateManager = new ReviewStateManager(workspaceRoot);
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
      (currentBranch, baseBranch, diff, compareType) =>
        this.loadReviewContent(currentBranch, baseBranch, diff, compareType),
      () => this.stateManager.getCurrentDiff()
    );

    // Initialize MCP integration service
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
    this.stateManager.setCurrentCompareType('branch');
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
      this.stateManager.setCurrentCompareType('branch');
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

  public async refreshDiff(): Promise<void> {
    if (!this.panelManager.getPanel()) {
      return;
    }

    const currentBranch = await this.gitBranchManager.getCurrentBranch(this.workspaceRoot);
    const baseBranch = this.stateManager.getCurrentBaseBranch();
    const compareType = this.stateManager.getCurrentCompareType();
    const diff =
      compareType === 'commit'
        ? await this.gitDiffExecutor.generateDiffFromCommitToHead(this.workspaceRoot, baseBranch)
        : await this.gitDiffExecutor.generateDiffFromBranch(this.workspaceRoot, baseBranch);

    this.stateManager.setCurrentDiff(diff);
    await this.loadReviewContent(currentBranch, baseBranch, diff, compareType);
  }

  private async loadReviewContent(
    currentBranch: string,
    baseBranch: string,
    diff: FileDiff[],
    compareType: 'branch' | 'commit' = 'branch'
  ) {
    try {
      this.loadingManager.updateLoadingStatus('Rendering diff...');

      this.stateManager.setCurrentCompareType(compareType);

      // CRITICAL FIX: Update the current base branch to maintain dropdown selection
      // This ensures that when refresh is clicked, it uses the user-selected branch
      // instead of reverting to the default main branch
      this.stateManager.setCurrentBaseBranch(baseBranch);

      // CRITICAL FIX: Update the current diff so loadComments() gets the correct data
      // Without this, getCurrentDiff() returns stale data and comments fail validation
      this.stateManager.setCurrentDiff(diff);

      // Get all branches for branch selector
      const allBranches = await this.gitBranchManager.getAllBranches(this.workspaceRoot);
      const currentBranchCommits = await this.gitBranchManager.getCurrentBranchCommits(
        this.workspaceRoot
      );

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
        currentBranchCommits,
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

  /**
   * Get MCP server status for UI display
   */
  public async getMCPStatus(): Promise<{
    status: 'running' | 'stopped' | 'error' | 'disabled';
    port?: number;
  }> {
    try {
      // Check if MCP is enabled in settings first
      const config = vscode.workspace.getConfiguration('branchReview');
      const mcpEnabled = config.get<boolean>('mcp.enabled', false);

      if (!mcpEnabled) {
        return { status: 'disabled' };
      }

      // With stdio transport, we don't have server status - just return enabled
      return { status: 'running' };
    } catch {
      return { status: 'error' };
    }
  }

  public async loadComments() {
    // Get ALL comments, not just valid ones, so edited comments are always shown
    // The frontend will handle displaying them appropriately
    const allComments = this.commentStorage.getAllComments();

    // Filter to only comments for files in the current diff
    const currentDiff = this.stateManager.getCurrentDiff();
    const filePaths = new Set(currentDiff.map(diff => diff.filePath));
    const relevantComments = allComments.filter(comment => filePaths.has(comment.filePath));

    // Add preRenderedHtml to comments for proper frontend display
    const commentsWithRenderedHtml = this.addRenderedHtmlToComments(relevantComments);

    this.panelManager.postMessage({
      command: WEBVIEW_COMMANDS.COMMENTS_UPDATED,
      comments: commentsWithRenderedHtml,
    });
  }

  /**
   * Add pre-rendered HTML to comments for frontend display
   */
  private addRenderedHtmlToComments(comments: any[]): any[] {
    return comments.map(comment => ({
      ...comment,
      preRenderedHtml: this.renderCommentHtml(comment),
    }));
  }

  /**
   * Pre-render comment HTML using the template system
   */
  private renderCommentHtml(comment: any): string {
    return commentTemplate({
      id: comment.id,
      filePath: comment.filePath,
      startLine: comment.startLine,
      endLine: comment.endLine,
      text: comment.text,
      renderedHtml: comment.renderedHtml,
      actor: comment.actor,
      timestamp: comment.timestamp,
    });
  }
}
