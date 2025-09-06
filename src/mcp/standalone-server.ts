#!/usr/bin/env node

/**
 * Standalone MCP Server for Branch Review
 * Uses the original framework architecture but runs via stdio transport
 */

import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createFrameworkMcpServer } from './server-framework.js';

async function main() {
  // Get workspace root from environment variable
  const workspaceRoot = process.env.WORKSPACE_ROOT || process.cwd();
  const extensionPath = process.env.EXTENSION_PATH;

  if (!extensionPath) {
    console.error('EXTENSION_PATH environment variable is required');
    process.exit(1);
  }

  try {
    // Create the MCP server using the original framework
    // Pass null for reviewStateManager and mcpCommentProcessor since they're not available in standalone mode
    const { server } = await createFrameworkMcpServer(
      null, // reviewStateManager - not available in standalone
      null, // mcpCommentProcessor - not available in standalone
      workspaceRoot
    );

    // Start the server with stdio transport
    const transport = new StdioServerTransport();
    await server.connect(transport);

    // Log to stderr so it doesn't interfere with MCP protocol on stdout
    console.error(`[MCP] Branch Review server started for workspace: ${workspaceRoot}`);
  } catch (error) {
    console.error('Failed to start MCP server:', error);
    process.exit(1);
  }
}

// Handle process termination gracefully
process.on('SIGINT', async () => {
  console.error('[MCP] Received SIGINT, shutting down...');
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.error('[MCP] Received SIGTERM, shutting down...');
  process.exit(0);
});

// Start the server
main().catch(error => {
  console.error('Server failed to start:', error);
  process.exit(1);
});
