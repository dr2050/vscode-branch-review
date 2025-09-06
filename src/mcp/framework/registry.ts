/**
 * MCP Registry - Auto-registration system that works with bundling
 * Tools and prompts register themselves when imported
 */

export interface ToolDefinition {
  name: string;
  description: string;
  inputSchema: any;
  handler: Function;
}

export interface PromptDefinition {
  name: string;
  description: string;
  config: any;
}

class McpRegistry {
  private tools = new Map<string, ToolDefinition>();
  private prompts = new Map<string, PromptDefinition>();

  registerTool(name: string, description: string, inputSchema: any, handler: Function) {
    this.tools.set(name, { name, description, inputSchema, handler });
  }

  registerPrompt(name: string, description: string, config: any) {
    this.prompts.set(name, { name, description, config });
  }

  getTools() {
    return this.tools;
  }

  getPrompts() {
    return this.prompts;
  }

  clear() {
    this.tools.clear();
    this.prompts.clear();
  }
}

export const registry = new McpRegistry();
