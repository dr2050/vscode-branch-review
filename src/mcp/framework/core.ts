/**
 * MCP Mini-Framework v2
 * Ultra-simplified convention-over-configuration approach
 *
 * Prompts: Just drop a .ts file with { description, prompt }
 * Tools: Create a directory with config.ts and handler.ts
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListPromptsRequestSchema,
  GetPromptRequestSchema,
  Tool,
  Prompt,
} from '@modelcontextprotocol/sdk/types.js';
import { registry } from './registry';
// Import auto-import to trigger self-registration
import './auto-import';

// Simplified interfaces
export interface PromptConfig {
  description: string;
  prompt: string;
}

export interface ToolConfig {
  description: string;
  inputSchema: any;
}

import type { McpContext } from '../server-framework';

/**
 * Auto-discovery functions for the new simplified conventions
 */

/**
 * Load prompts from registry - auto-registered when modules are imported
 */
async function loadPrompts(): Promise<Map<string, { definition: Prompt; config: PromptConfig }>> {
  const prompts = new Map();

  // Registry is already populated via static import of auto-import
  for (const [name, promptDef] of registry.getPrompts()) {
    const definition: Prompt = {
      name: promptDef.name,
      description: promptDef.description,
    };
    prompts.set(name, { definition, config: promptDef.config });
  }

  return prompts;
}

/**
 * Load tools from registry - auto-registered when modules are imported
 */
async function loadTools(): Promise<Map<string, { definition: Tool; handler: Function }>> {
  const tools = new Map();

  // Registry is already populated via static import of auto-import
  for (const [name, toolDef] of registry.getTools()) {
    const definition: Tool = {
      name: toolDef.name,
      description: toolDef.description,
      inputSchema: toolDef.inputSchema,
    };
    tools.set(name, { definition, handler: toolDef.handler });
  }

  return tools;
}

/**
 * Creates an MCP server instance with auto-discovered tools and prompts.
 * This factory function is called per-request by mcp-http-server.
 */
export async function createMcpServer(context: McpContext): Promise<{ server: Server }> {
  const tools = await loadTools();
  const prompts = await loadPrompts();

  const server = new Server(
    {
      name: 'branch-review',
      version: '0.7.0',
    },
    {
      capabilities: {
        tools: {},
        prompts: {},
      },
    }
  );

  // List tools handler
  server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
      tools: Array.from(tools.values()).map(t => t.definition),
    };
  });

  // Call tool handler
  server.setRequestHandler(CallToolRequestSchema, async request => {
    const { name, arguments: args } = request.params;
    const tool = tools.get(name);

    if (tool) {
      return await tool.handler(args, context);
    }
    throw new Error(`Unknown tool: ${name}`);
  });

  // List prompts handler
  server.setRequestHandler(ListPromptsRequestSchema, async () => {
    return {
      prompts: Array.from(prompts.values()).map(p => p.definition),
    };
  });

  // Get prompt handler
  server.setRequestHandler(GetPromptRequestSchema, async request => {
    const { name } = request.params;
    const prompt = prompts.get(name);

    if (prompt) {
      return {
        description: prompt.definition.description,
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: prompt.config.prompt,
            },
          },
        ],
      };
    }
    throw new Error(`Unknown prompt: ${name}`);
  });

  return { server };
}
