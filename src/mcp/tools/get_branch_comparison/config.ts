import { registerTool } from '../../framework/auto-register';
import handler from './handler';

const config = {
  description:
    'Get the current branch comparison with full structured diff data from Branch Review extension. Returns detailed information about which files changed, their content, and line-by-line changes including uncommitted changes. Uses common ancestor logic to show only branch-specific changes.',
  inputSchema: {
    type: 'object',
    properties: {},
    required: [],
  },
};

// Self-register this tool
registerTool('get_branch_comparison', config, handler);

// Export for compatibility
export default config;
