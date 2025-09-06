/**
 * MCP Framework - Convention over Configuration
 * 
 * Auto-discovery and registration system for MCP tools and prompts
 * Works with bundling by using a registry pattern instead of filesystem discovery
 */

export { createMcpServer } from './core';
export { registry } from './registry';
export { registerTool, registerPrompt } from './auto-register';

// Auto-import all tools and prompts to trigger self-registration
import './auto-import';
