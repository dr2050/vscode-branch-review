import { McpContext } from '../../server-framework';
import { unescapeText } from '../../utils/textUtils';
import { ServiceFactory, UINotificationBridge, MarkdownRenderer } from '../../../services';

/**
 * Handler for submit_bulk_ai_comments tool
 */
export default async function handler(args: any, context: McpContext): Promise<any> {
  const { workspaceRoot } = context;

  if (!workspaceRoot) {
    throw new Error('Workspace root is required');
  }

  try {
    // Simple validation
    if (!args.comments || !Array.isArray(args.comments)) {
      throw new Error('Missing required field: comments (must be an array)');
    }

    // Use the ServiceFactory to create all services with proper dependency injection
    const services = ServiceFactory.createStandaloneServices(workspaceRoot);
    const { commentStorage, gitDiffExecutor, gitBranchManager, mcpCommentProcessor } = services;

    // Create UI notification bridge for real-time updates
    const uiNotificationBridge = new UINotificationBridge(workspaceRoot);

    // Use GitBranchManager's method to get the default branch
    const baseBranch = await gitBranchManager.getDefaultBranch(workspaceRoot);
    const currentBranch = await gitBranchManager.getCurrentBranch(workspaceRoot);

    // Get current diff to validate comments against
    const currentDiff = await gitDiffExecutor.generateDiffFromBranch(workspaceRoot, baseBranch);

    const results = [];
    let successCount = 0;
    let errorCount = 0;

    for (const commentData of args.comments) {
      try {
        // Validate required fields
        if (!commentData.filePath || !commentData.startLine || !commentData.text) {
          throw new Error('Missing required fields: filePath, startLine, text');
        }

        // Find the file diff for validation
        const fileDiff = currentDiff.find(diff => diff.filePath === commentData.filePath);
        if (!fileDiff) {
          throw new Error(`File not found in current diff: ${commentData.filePath}`);
        }

        // Convert escaped newlines to actual newlines (in case AI sends \n instead of actual newlines)
        const unescapedText = unescapeText(commentData.text);

        // Create the complete comment object matching the UI structure
        const comment = {
          id: `${Date.now()}${Math.random().toString(36).substr(2, 9)}`, // Match UI ID format
          filePath: commentData.filePath,
          startLine: commentData.startLine,
          endLine: commentData.endLine || commentData.startLine,
          text: unescapedText, // Use unescaped text with actual newlines
          renderedHtml: MarkdownRenderer.renderMarkdown(unescapedText), // Render markdown to HTML
          codeSnippet: fileDiff.newContent
            .split('\n')
            .slice(commentData.startLine - 1, commentData.endLine || commentData.startLine)
            .join('\n'),
          timestamp: new Date().toISOString(),
          actor: 'ai' as const,
          anchor: commentStorage.createCommentAnchor(
            baseBranch,
            currentBranch,
            fileDiff,
            commentData.startLine,
            commentData.endLine || commentData.startLine
          ),
          status: 'current' as const,
        };

        // Add comment using extension service (includes validation)
        commentStorage.addComment(comment);

        results.push({
          success: true,
          filePath: commentData.filePath,
          startLine: commentData.startLine,
          endLine: commentData.endLine || commentData.startLine,
          commentId: comment.id,
        });
        successCount++;
      } catch (error) {
        results.push({
          success: false,
          filePath: commentData.filePath,
          startLine: commentData.startLine,
          error: error instanceof Error ? error.message : String(error),
        });
        errorCount++;
      }
    }

    const summary = `Successfully submitted ${successCount} comments, ${errorCount} failed.`;

    // Notify the extension UI to refresh comments (real-time update)
    if (successCount > 0) {
      uiNotificationBridge.notifyCommentsUpdated();
    }

    return {
      content: [
        {
          type: 'text',
          text: `${summary}\n\nResults:\n${results
            .map(r =>
              r.success
                ? `✅ ${r.filePath}:${r.startLine} - Comment added (ID: ${r.commentId})`
                : `❌ ${r.filePath}:${r.startLine} - Error: ${r.error}`
            )
            .join('\n')}`,
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: `Error submitting comments: ${error instanceof Error ? error.message : String(error)}`,
        },
      ],
    };
  }
}
