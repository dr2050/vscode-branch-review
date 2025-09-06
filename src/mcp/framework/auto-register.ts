/**
 * Auto-registration helpers for tools and prompts
 * These functions are called by individual tool/prompt files to register themselves
 */

import { registry } from './registry';

/**
 * Register a tool - call this from tool files
 */
export function registerTool(name: string, config: { description: string; inputSchema: any }, handler: Function) {
  registry.registerTool(name, config.description, config.inputSchema, handler);
}

/**
 * Register a prompt - call this from prompt files  
 */
export function registerPrompt(name: string, config: { description: string; prompt: string }) {
  registry.registerPrompt(name, config.description, config);
}
