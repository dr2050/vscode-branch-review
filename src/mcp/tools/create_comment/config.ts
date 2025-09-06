import { registerTool } from '../../framework/auto-register';
import handler from './handler';

const config = {
  description:
    'Create a new comment on a specific line in a file. Use this to add feedback, suggestions, or notes to specific lines of code.',
  inputSchema: {
    type: 'object',
    properties: {
      filePath: {
        type: 'string',
        description: 'Path to the file (relative to workspace root)',
      },
      lineNumber: {
        type: 'number',
        description: 'Line number where the comment should be placed (1-based)',
      },
      content: {
        type: 'string',
        description:
          'Comment content (supports Markdown, max 150 chars, max 3 lines). Be helpful and explanatory.',
      },
    },
    required: ['filePath', 'lineNumber', 'content'],
  },
};

// Self-register this tool
registerTool('create_comment', config, handler);

// Export for compatibility
export default config;
