import { McpContext } from '../../server-framework';
import { ServiceFactory, UINotificationBridge } from '../../../services';
import { unescapeText } from '../../utils/textUtils';

/**
 * Handler for edit_comment tool
 */
export default async function handler(args: any, context: McpContext): Promise<any> {
  const { workspaceRoot } = context;

  if (!workspaceRoot) {
    throw new Error('Workspace root is required');
  }

  try {
    // Validate required fields
    if (!args.commentId || !args.newText) {
      throw new Error('Missing required fields: commentId, newText');
    }

    // Create mock VSCode context and use extension services
    // Use the ServiceFactory to create all services with proper dependency injection
    const services = ServiceFactory.createStandaloneServices(workspaceRoot);
    const { commentStorage } = services;

    // Create UI notification bridge for real-time updates
    const uiNotificationBridge = new UINotificationBridge(workspaceRoot);

    // Find the existing comment
    const allComments = commentStorage.getAllComments();
    const existingComment = allComments.find(c => c.id === args.commentId);

    if (!existingComment) {
      throw new Error(`Comment not found with ID: ${args.commentId}`);
    }

    // Convert escaped newlines to actual newlines (in case AI sends \n instead of actual newlines)
    const unescapedText = unescapeText(args.newText);

    // Update the comment using extension service
    commentStorage.updateComment(args.commentId, unescapedText);

    // Get the updated comment
    const updatedComment = commentStorage.getAllComments().find(c => c.id === args.commentId);
    if (!updatedComment) {
      throw new Error('Comment not found after update');
    }

    // Notify the extension UI to refresh comments (real-time update)
    uiNotificationBridge.notifyCommentsUpdated();

    return {
      content: [
        {
          type: 'text',
          text: `✅ Comment updated successfully!\n\nFile: ${updatedComment.filePath}\nLine: ${updatedComment.startLine}${updatedComment.endLine !== updatedComment.startLine ? `-${updatedComment.endLine}` : ''}\nNew Text: ${updatedComment.text}\nUpdated: ${updatedComment.timestamp}`,
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: `Error editing comment: ${error instanceof Error ? error.message : String(error)}`,
        },
      ],
    };
  }
}
