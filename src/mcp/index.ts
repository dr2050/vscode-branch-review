/**
 * MCP Module - Clean Directory-Based Organization
 *
 * This module provides a clean, directory-based organization for MCP tools and prompts
 * using the official @modelcontextprotocol/sdk + mcp-http-server for HTTP transport.
 *
 * Structure:
 * - tools/: Individual tool definitions and handlers
 * - prompts/: Individual prompt definitions and content
 * - server.ts: MCP server using official SDK + mcp-http-server
 * - integration.ts: Hybrid integration (VSCode commands + HTTP server)
 *
 * Hybrid mode: MCP functionality works both within the extension (VSCode commands)
 * and externally via HTTP server for AI agents like Cursor Chat.
 */

export { MCPIntegration } from './integration';
export { createFrameworkMcpServer } from './server-framework';
