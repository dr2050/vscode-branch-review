import { McpContext } from '../../server-framework';
import { ServiceFactory, UINotificationBridge } from '../../../services';

/**
 * Handler for delete_comment tool
 */
export default async function handler(args: any, context: McpContext): Promise<any> {
  const { workspaceRoot } = context;

  if (!workspaceRoot) {
    throw new Error('Workspace root is required');
  }

  try {
    // Validate required fields
    if (!args.commentId) {
      throw new Error('Missing required field: commentId');
    }

    // Create mock VSCode context and use extension services
    // Use the ServiceFactory to create all services with proper dependency injection
    const services = ServiceFactory.createStandaloneServices(workspaceRoot);
    const { commentStorage } = services;

    // Create UI notification bridge for real-time updates
    const uiNotificationBridge = new UINotificationBridge(workspaceRoot);

    // Find the existing comment first (for confirmation)
    const allComments = commentStorage.getAllComments();
    const existingComment = allComments.find(c => c.id === args.commentId);

    if (!existingComment) {
      throw new Error(`Comment not found with ID: ${args.commentId}`);
    }

    // Delete the comment using extension service
    commentStorage.deleteComment(args.commentId);

    // Notify the extension UI to refresh comments (real-time update)
    uiNotificationBridge.notifyCommentsUpdated();

    return {
      content: [
        {
          type: 'text',
          text: `✅ Comment deleted successfully!\n\nDeleted comment:\nFile: ${existingComment.filePath}\nLine: ${existingComment.startLine}${existingComment.endLine !== existingComment.startLine ? `-${existingComment.endLine}` : ''}\nText: ${existingComment.text}`,
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: `Error deleting comment: ${error instanceof Error ? error.message : String(error)}`,
        },
      ],
    };
  }
}
