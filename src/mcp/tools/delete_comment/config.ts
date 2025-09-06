import { registerTool } from '../../framework/auto-register';
import handler from './handler';

const config = {
  description:
    'Delete an existing comment from the Branch Review extension. Use this to remove comments that are no longer relevant or were added in error. This action cannot be undone.',
  inputSchema: {
    type: 'object',
    properties: {
      commentId: {
        type: 'string',
        description: 'The ID of the comment to delete (get this from list_comments tool)',
      },
    },
    required: ['commentId'],
  },
};

// Self-register this tool
registerTool('delete_comment', config, handler);

// Export for compatibility
export default config;
