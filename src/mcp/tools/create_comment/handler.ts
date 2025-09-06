import { unescapeText } from '../../utils/textUtils';
import { ServiceFactory, UINotificationBridge, MarkdownRenderer } from '../../../services';

const handler = async (args: any) => {
  const { filePath, lineNumber, content } = args;

  if (!filePath || !lineNumber || !content) {
    throw new Error('Missing required parameters: filePath, lineNumber, and content are required');
  }

  if (typeof lineNumber !== 'number' || lineNumber < 1) {
    throw new Error('lineNumber must be a positive number (1-based)');
  }

  if (typeof content !== 'string' || content.trim().length === 0) {
    throw new Error('content must be a non-empty string');
  }

  try {
    // Get workspace root from environment
    const workspaceRoot = process.env.WORKSPACE_ROOT;
    if (!workspaceRoot) {
      throw new Error('WORKSPACE_ROOT environment variable not set');
    }

    // Use services with static imports
    const services = ServiceFactory.createStandaloneServices(workspaceRoot);
    const { commentStorage, gitBranchManager, gitDiffExecutor } = services;

    // Create UI notification bridge for real-time updates
    const uiNotificationBridge = new UINotificationBridge(workspaceRoot);

    // Use GitBranchManager's method to get the default branch
    const baseBranch = await gitBranchManager.getDefaultBranch(workspaceRoot);
    const currentBranch = await gitBranchManager.getCurrentBranch(workspaceRoot);

    // Get the file diff to create proper anchor
    const fileDiffs = await gitDiffExecutor.generateDiffFromBranch(workspaceRoot, baseBranch);
    const fileDiff = fileDiffs.find(diff => diff.filePath === filePath);

    if (!fileDiff) {
      throw new Error(
        `File ${filePath} not found in current diff. Make sure the file exists and has changes.`
      );
    }

    // Create the anchor using CommentStorage's method
    const anchor = commentStorage.createCommentAnchor(
      baseBranch,
      currentBranch,
      fileDiff,
      lineNumber,
      lineNumber // Single line comment
    );

    // Convert escaped newlines to actual newlines (in case AI sends \n instead of actual newlines)
    const unescapedContent = unescapeText(content.trim());

    // Create the complete comment object matching the UI structure
    const comment = {
      id: `${Date.now()}${Math.random().toString(36).substr(2, 9)}`, // Match UI ID format
      filePath,
      startLine: lineNumber,
      endLine: lineNumber,
      text: unescapedContent,
      renderedHtml: MarkdownRenderer.renderMarkdown(unescapedContent), // Render markdown to HTML
      codeSnippet: `Line ${lineNumber}`,
      timestamp: new Date().toISOString(),
      actor: 'ai' as const,
      anchor,
      status: 'current' as const,
    };

    // Add the comment using CommentStorage
    commentStorage.addComment(comment);

    // Notify the extension UI to refresh comments (real-time update)
    uiNotificationBridge.notifyCommentsUpdated();

    return {
      content: [
        {
          type: 'text',
          text: `✅ Comment created successfully on ${filePath}:${lineNumber}`,
        },
      ],
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('[create_comment] Error:', errorMessage);

    return {
      content: [
        {
          type: 'text',
          text: `❌ Error creating comment: ${errorMessage}`,
        },
      ],
      isError: true,
    };
  }
};

export default handler;
