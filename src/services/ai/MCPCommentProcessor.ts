import { CommentStorage } from '../comments/CommentStorage';
import { GitBranchManager } from '../git/GitBranchManager';
import { MarkdownRenderer } from '../markdown/MarkdownRenderer';
import { FileDiff } from '../index';
import {
  CommentFieldValidator,
  CommentContentValidator,
  CommentVisibilityValidator,
} from '../commentValidation';

/**
 * MCP Comment Processor
 * Single responsibility: Process and validate MCP comment submissions
 *
 * 🤖 AI GUIDANCE:
 * - This class has single responsibility: MCP comment processing
 * - Small and focused on comment validation and submission only
 * - Contains all comment processing logic
 */
export class MCPCommentProcessor {
  private visibilityValidator: CommentVisibilityValidator;

  constructor(
    private commentStorage: CommentStorage,
    private gitBranchManager: GitBranchManager,
    private workspaceRoot: string,
    private onCommentsUpdated: () => void
  ) {
    this.visibilityValidator = new CommentVisibilityValidator(gitBranchManager, workspaceRoot);
  }

  /**
   * Update the comments updated callback
   */
  setCommentsUpdatedCallback(callback: () => void): void {
    this.onCommentsUpdated = callback;
  }

  /**
   * Get all comments with optional file filtering
   */
  getComments(filePath?: string): any[] {
    let comments = this.commentStorage.getAllComments();

    if (filePath) {
      comments = comments.filter((comment: any) => comment.filePath === filePath);
    }

    return comments;
  }

  /**
   * Update an existing comment
   */
  updateComment(commentId: string, newText: string): any {
    // Get the comment before updating to return it
    const comments = this.commentStorage.getAllComments();
    const existingComment = comments.find((c: any) => c.id === commentId);

    if (!existingComment) {
      throw new Error(`Comment with id ${commentId} not found`);
    }

    // Update the comment (CommentStorage now handles HTML generation)
    this.commentStorage.updateComment(commentId, newText);
    this.onCommentsUpdated();

    // Return the updated comment with new rendered HTML
    const renderedHtml = MarkdownRenderer.renderMarkdown(newText);
    return {
      ...existingComment,
      text: newText,
      renderedHtml: renderedHtml,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Delete a comment by ID
   */
  deleteComment(commentId: string): any {
    // Get the comment before deleting to return it
    const comments = this.commentStorage.getAllComments();
    const existingComment = comments.find((c: any) => c.id === commentId);

    if (!existingComment) {
      throw new Error(`Comment with id ${commentId} not found`);
    }

    // Delete the comment (CommentStorage.deleteComment returns void)
    this.commentStorage.deleteComment(commentId);
    this.onCommentsUpdated();

    // Return the deleted comment
    return existingComment;
  }

  /**
   * Process bulk AI comment submission
   */
  async processBulkComments(args: any, reviewStateManager: any): Promise<any> {
    try {
      // Validate required fields
      if (!args.comments || !Array.isArray(args.comments)) {
        throw new Error('Missing required field: comments (must be an array)');
      }

      if (args.comments.length === 0) {
        throw new Error('Comments array cannot be empty');
      }

      const results: string[] = [];
      const errors: string[] = [];

      // Process each comment
      for (let i = 0; i < args.comments.length; i++) {
        const commentArgs = args.comments[i];
        try {
          await this.processIndividualComment(commentArgs, i + 1, reviewStateManager, results);
        } catch (error) {
          const errorMsg = `✗ Comment ${i + 1}: ${error instanceof Error ? error.message : String(error)}`;
          errors.push(errorMsg);
        }
      }

      // Trigger UI update
      this.onCommentsUpdated();

      const summary = `Processed ${args.comments.length} comments: ${results.length} successful, ${errors.length} failed`;
      const allResults = [summary, ...results, ...errors].join('\n');

      return {
        content: [
          {
            type: 'text',
            text: allResults,
          },
        ],
      };
    } catch (error) {
      throw new Error(
        `Failed to submit bulk AI comments: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * Process individual comment
   */
  private async processIndividualComment(
    commentArgs: any,
    commentIndex: number,
    reviewStateManager: any,
    results: string[]
  ): Promise<void> {
    // Use dedicated validation classes for clean separation of concerns
    CommentFieldValidator.validate(commentArgs, commentIndex);
    CommentContentValidator.validate(commentArgs, commentIndex);

    // Validate visibility and get file diff
    const fileDiff = await this.visibilityValidator.validate(
      commentArgs,
      commentIndex,
      reviewStateManager
    );

    let anchor;
    let codeSnippet = `Line ${commentArgs.startLine}`;

    if (fileDiff) {
      // Use proper anchor creation with file content
      anchor = this.commentStorage.createCommentAnchor(
        reviewStateManager?.getCurrentBaseBranch() || 'main',
        await this.gitBranchManager.getCurrentBranch(this.workspaceRoot).catch(() => 'current'),
        fileDiff,
        commentArgs.startLine,
        commentArgs.endLine || commentArgs.startLine
      );

      // Extract actual code snippet from file content
      const fileLines = fileDiff.newContent.split('\n');
      const endLine = commentArgs.endLine || commentArgs.startLine;
      if (commentArgs.startLine <= fileLines.length && endLine <= fileLines.length) {
        codeSnippet = fileLines.slice(commentArgs.startLine - 1, endLine).join('\n');
      }
    } else {
      // Fallback anchor if file not found in current diff
      anchor = {
        baseBranch: reviewStateManager?.getCurrentBaseBranch() || 'main',
        currentBranch: await this.gitBranchManager
          .getCurrentBranch(this.workspaceRoot)
          .catch(() => 'current'),
        lineContent: '',
        contextLines: { before: [], after: [] },
        originalLineNumbers: {
          start: commentArgs.startLine,
          end: commentArgs.endLine || commentArgs.startLine,
        },
      };
    }

    // Create AI comment with required fields including rendered HTML
    this.commentStorage.addComment({
      id: `ai-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      filePath: commentArgs.filePath,
      startLine: commentArgs.startLine,
      endLine: commentArgs.endLine || commentArgs.startLine,
      text: commentArgs.text,
      renderedHtml: MarkdownRenderer.renderMarkdown(commentArgs.text), // Add rendered HTML for proper display
      actor: 'ai' as const,
      timestamp: new Date().toISOString(),
      codeSnippet,
      anchor,
      status: 'current' as const,
    });

    const lineRange =
      commentArgs.startLine === commentArgs.endLine
        ? `line ${commentArgs.startLine}`
        : `lines ${commentArgs.startLine}-${commentArgs.endLine}`;

    results.push(`✓ Comment ${commentIndex}: ${commentArgs.filePath} at ${lineRange}`);
  }
}
