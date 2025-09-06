import { registerTool } from '../../framework/auto-register';
import handler from './handler';

const config = {
  description:
    'List all comments from the Branch Review extension. Returns both valid and outdated comments with their current status. Useful for understanding existing feedback and avoiding duplicate comments.',
  inputSchema: {
    type: 'object',
    properties: {
      includeOutdated: {
        type: 'boolean',
        description: 'Whether to include outdated/invalid comments in the results (default: false)',
      },
    },
    required: [],
  },
};

// Self-register this tool
registerTool('list_comments', config, handler);

// Export for compatibility
export default config;
