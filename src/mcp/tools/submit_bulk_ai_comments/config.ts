import { registerTool } from '../../framework/auto-register';
import handler from './handler';

const config = {
  description:
    'Submit multiple AI-generated comments at once to the Branch Review extension. CRITICAL: Only comment on VISIBLE lines in the diff. Prioritize modified lines (added/deleted/changed) for best visibility. If you need to reference invisible lines, comment on the nearest visible line and mention the invisible line in your comment text. Each comment must be helpful and explanatory (max 150 chars), target specific lines (max 3 lines), and focus on ONE issue per comment.',
  inputSchema: {
    type: 'object',
    properties: {
      comments: {
        type: 'array',
        description:
          'Array of comments to submit. Each comment should be action-oriented and target a specific issue.',
        items: {
          type: 'object',
          properties: {
            filePath: {
              type: 'string',
              description: 'Path to the file (relative to repository root)',
            },
            startLine: {
              type: 'number',
              description:
                'Starting line number (1-based). MUST be on a visible line in the diff. Prioritize modified lines for best visibility.',
            },
            endLine: {
              type: 'number',
              description:
                'Ending line number (1-based, optional). If provided, max 3 lines total. All lines must be visible in the diff.',
            },
            text: {
              type: 'string',
              description:
                'Comment text (max 150 chars, max 3 lines). Be helpful and explanatory - explain WHY the change is needed, not just WHAT to change. Be nice and constructive.',
            },
          },
          required: ['filePath', 'startLine', 'text'],
        },
      },
    },
    required: ['comments'],
  },
};

// Self-register this tool
registerTool('submit_bulk_ai_comments', config, handler);

// Export for compatibility
export default config;
