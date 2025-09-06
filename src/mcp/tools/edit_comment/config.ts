import { registerTool } from '../../framework/auto-register';
import handler from './handler';

const config = {
  description:
    'Edit an existing comment in the Branch Review extension. Use this to update comment text while preserving the comment ID and position. Useful for refining feedback or correcting mistakes.',
  inputSchema: {
    type: 'object',
    properties: {
      commentId: {
        type: 'string',
        description: 'The ID of the comment to edit (get this from list_comments tool)',
      },
      newText: {
        type: 'string',
        description:
          'The new text for the comment (max 150 chars, max 3 lines). Be helpful and explanatory.',
      },
    },
    required: ['commentId', 'newText'],
  },
};

// Self-register this tool
registerTool('edit_comment', config, handler);

// Export for compatibility
export default config;
