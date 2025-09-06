import { McpContext } from '../../server-framework';
import { ServiceFactory } from '../../../services';

/**
 * Handler for list_comments tool
 */
export default async function handler(args: any, context: McpContext): Promise<any> {
  const { workspaceRoot } = context;

  if (!workspaceRoot) {
    throw new Error('Workspace root is required');
  }

  try {
    const includeOutdated = args.includeOutdated || false;

    // Use the ServiceFactory to create all services with proper dependency injection
    const services = ServiceFactory.createStandaloneServices(workspaceRoot);
    const { commentStorage, gitDiffExecutor, gitBranchManager } = services;

    // Use GitBranchManager's method to get the default branch
    const baseBranch = await gitBranchManager.getDefaultBranch(workspaceRoot);

    // Get current diff for validation
    const currentDiff = await gitDiffExecutor.generateDiffFromBranch(workspaceRoot, baseBranch);

    let comments;
    if (includeOutdated) {
      // Get all comments with validation status
      comments = commentStorage.getAllCommentsWithStatus(currentDiff);
    } else {
      // Get only valid comments
      comments = commentStorage.getValidCommentsForDiff(currentDiff);
    }

    // Format comments for display
    const formattedComments = comments.map(comment => {
      const baseComment = {
        id: comment.id,
        filePath: comment.filePath,
        startLine: comment.startLine,
        endLine: comment.endLine,
        text: comment.text,
        actor: comment.actor,
        timestamp: comment.timestamp,
        status: comment.status,
      };

      // Add validation info if available (for includeOutdated=true)
      if ('validationInfo' in comment) {
        return {
          ...baseComment,
          validationInfo: comment.validationInfo,
        };
      }

      return baseComment;
    });

    const summary = `Found ${formattedComments.length} comment${formattedComments.length === 1 ? '' : 's'}${includeOutdated ? ' (including outdated)' : ' (valid only)'}`;

    // Group comments by file for better readability
    const commentsByFile = formattedComments.reduce(
      (acc, comment) => {
        if (!acc[comment.filePath]) {
          acc[comment.filePath] = [];
        }
        acc[comment.filePath].push(comment);
        return acc;
      },
      {} as Record<string, typeof formattedComments>
    );

    let output = `${summary}\n\n`;

    if (formattedComments.length === 0) {
      output += 'No comments found.';
    } else {
      for (const [filePath, fileComments] of Object.entries(commentsByFile)) {
        output += `## ${filePath}\n`;
        for (const comment of fileComments) {
          const lineRange =
            comment.startLine === comment.endLine
              ? `Line ${comment.startLine}`
              : `Lines ${comment.startLine}-${comment.endLine}`;

          output += `- **${lineRange}** (${comment.actor}, ${comment.status}): ${comment.text}\n`;
          output += `  *ID: ${comment.id}, Created: ${comment.timestamp}*\n`;

          if (
            'validationInfo' in comment &&
            comment.validationInfo &&
            typeof comment.validationInfo === 'object' &&
            'isValid' in comment.validationInfo
          ) {
            const validationInfo = comment.validationInfo as { isValid: boolean; reason?: string };
            output += `  *Validation: ${validationInfo.isValid ? 'Valid' : 'Invalid'} - ${validationInfo.reason || 'No reason'}*\n`;
          }
          output += '\n';
        }
      }
    }

    return {
      content: [
        {
          type: 'text',
          text: output,
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: `Error listing comments: ${error instanceof Error ? error.message : String(error)}`,
        },
      ],
    };
  }
}
