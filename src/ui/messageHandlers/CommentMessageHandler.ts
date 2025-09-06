import { CommentStorage, FileDiff, WEBVIEW_COMMANDS, MarkdownRenderer } from '../../services';
import { GitBranchManager } from '../../services';
import { commentTemplate } from '../templates/UITemplates';

/**
 * Handles comment-related webview messages
 * Focused on comment CRUD operations
 */
export class CommentMessageHandler {
  constructor(
    private commentStorage: CommentStorage,
    private gitBranchManager: GitBranchManager,
    private workspaceRoot: string,
    private reviewPanel: any, // ReviewPanel - avoiding circular dependency
    private getCurrentDiff: () => FileDiff[]
  ) {}

  /**
   * Pre-render comment HTML using the template system
   */
  private renderCommentHtml(comment: any): string {
    const result = commentTemplate({
      id: comment.id,
      filePath: comment.filePath,
      startLine: comment.startLine,
      endLine: comment.endLine,
      text: comment.text,
      renderedHtml: comment.renderedHtml,
      actor: comment.actor,
      timestamp: comment.timestamp,
    });

    return result;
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

  async handleAddComment(data: any): Promise<void> {
    const { filePath, startLine, endLine, text, codeSnippet, actor = 'user' } = data;
    const currentDiff = this.getCurrentDiff();
    const fileDiff = currentDiff.find(f => f.filePath === filePath);

    if (!fileDiff) {
      throw new Error(`File not found in current diff: ${filePath}`);
    }

    const currentBranch = await this.gitBranchManager.getCurrentBranch(this.workspaceRoot);
    const baseBranch = this.reviewPanel.getCurrentBaseBranch();

    // Create the comment object with pre-rendered markdown
    const commentId = `comment-${Date.now()}`;
    const renderedHtml = MarkdownRenderer.renderMarkdown(text);

    const comment = {
      id: commentId,
      filePath,
      startLine,
      endLine,
      text,
      renderedHtml,
      codeSnippet,
      timestamp: new Date().toISOString(),
      actor: actor as 'user' | 'ai',
      anchor: this.commentStorage.createCommentAnchor(
        baseBranch,
        currentBranch,
        fileDiff,
        startLine,
        endLine
      ),
      status: 'current' as const,
    };

    // Add the comment
    this.commentStorage.addComment(comment);

    const validComments = this.commentStorage.getValidCommentsForDiff(currentDiff);
    this.reviewPanel.postMessage({
      command: WEBVIEW_COMMANDS.COMMENTS_UPDATED,
      comments: this.addRenderedHtmlToComments(validComments),
    });
  }

  async handleUpdateComment(data: any): Promise<void> {
    const { commentId, text } = data;

    // Update comment - CommentStorage now handles HTML rendering internally
    this.commentStorage.updateComment(commentId, text);

    const currentDiff = this.getCurrentDiff();
    const validComments = this.commentStorage.getValidCommentsForDiff(currentDiff);
    this.reviewPanel.postMessage({
      command: WEBVIEW_COMMANDS.COMMENTS_UPDATED,
      comments: this.addRenderedHtmlToComments(validComments),
    });
  }

  async handleDeleteComment(data: any): Promise<void> {
    const { commentId } = data;
    this.commentStorage.deleteComment(commentId);

    const currentDiff = this.getCurrentDiff();
    const validComments = this.commentStorage.getValidCommentsForDiff(currentDiff);
    this.reviewPanel.postMessage({
      command: WEBVIEW_COMMANDS.COMMENTS_UPDATED,
      comments: this.addRenderedHtmlToComments(validComments),
    });
  }

  async handleDeleteAllComments(): Promise<void> {
    const currentDiff = this.getCurrentDiff();
    const validComments = this.commentStorage.getValidCommentsForDiff(currentDiff);

    validComments.forEach(comment => {
      this.commentStorage.deleteComment(comment.id);
    });

    this.reviewPanel.postMessage({
      command: WEBVIEW_COMMANDS.COMMENTS_UPDATED,
      comments: [],
    });
  }
}
