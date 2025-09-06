/**
 * MCP Server using Ultra-Simplified Mini-Framework v2
 * Convention-over-configuration: just drop files in tools/ or prompts/ and they work!
 */

import { createMcpServer } from './framework';

export interface McpContext {
  reviewStateManager?: any;
  mcpCommentProcessor?: any;
  workspaceRoot?: string;
}

/**
 * Creates an MCP server with auto-discovery of tools and prompts
 * Each server instance handles one workspace (per-instance model)
 */
export async function createFrameworkMcpServer(
  reviewStateManager?: any,
  mcpCommentProcessor?: any,
  workspaceRoot?: string
) {
  // Create context for this specific workspace
  const context: McpContext = {
    reviewStateManager,
    mcpCommentProcessor,
    workspaceRoot: workspaceRoot || process.cwd(),
  };

  return await createMcpServer(context);
}
