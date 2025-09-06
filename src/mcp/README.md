# MCP Integration - Self-Registering Framework! 🎯

This directory contains a **self-registering framework** for MCP that **eliminates manual registry maintenance** using **drop-in/drop-out** tools and prompts.

## 🎉 **What You Get**

✅ **Self-Registration** - Tools and prompts register themselves when imported
✅ **Drop-in/Drop-out** - Just add/remove files - no central registry to maintain
✅ **Bundle-Friendly** - Works with Bun, webpack, esbuild, etc.
✅ **Convention over Configuration** - Minimal boilerplate
✅ **Official MCP SDK** - Built on top of `@modelcontextprotocol/sdk`
✅ **Zero Configuration** - Auto-registered via Cursor Extension API

## 📁 **Directory Structure**

```
src/mcp/
├── framework/                           # Self-registering framework
│   ├── index.ts                        # Main exports
│   ├── core.ts                         # Framework logic
│   ├── registry.ts                     # In-memory registry
│   ├── auto-register.ts                # Registration helpers
│   └── auto-import.ts                  # Auto-imports barrel exports
├── tools/                              # Self-registering tools
│   ├── index.ts                        # Barrel export (add tools here!)
│   ├── get_branch_comparison/
│   │   ├── config.ts                   # Config + self-registration
│   │   └── handler.ts                  # Handler function
│   └── submit_bulk_ai_comments/
│       ├── config.ts                   # Config + self-registration
│       └── handler.ts                  # Handler function
├── prompts/                            # Self-registering prompts
│   ├── index.ts                        # Barrel export (add prompts here!)
│   └── code_review.ts                  # Prompt + self-registration
├── server-framework.ts                 # Framework-based server factory
├── integration.ts                      # VSCode extension integration
└── index.ts                           # Main MCP exports
```

## 🔧 **Adding a New Tool (2 steps)**

### 1. Create Tool Files

**`tools/my_awesome_tool/config.ts`**:
```typescript
import { registerTool } from '../../framework/auto-register';
import handler from './handler';

const config = {
  description: 'Does something awesome with the code',
  inputSchema: {
    type: 'object',
    properties: {
      input: { type: 'string', description: 'What to do' }
    },
    required: ['input']
  }
};

// Self-register this tool ✨
registerTool('my_awesome_tool', config, handler);

export default config;
```

**`tools/my_awesome_tool/handler.ts`**:
```typescript
import { McpContext } from '../../server-framework';

export default async function handler(args: any, context: McpContext): Promise<any> {
  const { reviewStateManager, workspaceRoot } = context;

  // Your awesome logic here
  return { result: 'Amazing!' };
}
```

### 2. Add to Barrel Export

Add **one line** to `tools/index.ts`:
```typescript
export * from './my_awesome_tool/config';
```

Done! ✨

Your tool is now available to AI agents. No manual registry, no boilerplate!

## 📝 **Adding a New Prompt (2 steps)**

### 1. Create Prompt File

**`prompts/my_awesome_prompt.ts`**:
```typescript
import { registerPrompt } from '../framework/auto-register';

const myPrompt = {
  description: 'Provides awesome code analysis',
  prompt: `You are an expert code reviewer. Analyze the code and provide awesome insights...`
};

// Self-register this prompt ✨
registerPrompt('my_awesome_prompt', myPrompt);

export default myPrompt;
```

### 2. Add to Barrel Export

Add **one line** to `prompts/index.ts`:
```typescript
export * from './my_awesome_prompt';
```

## 🚀 **How It Works**

1. **Self-Registration**: Each tool/prompt calls `registerTool()` or `registerPrompt()` when imported
2. **Barrel Exports**: `tools/index.ts` and `prompts/index.ts` export all tools/prompts
3. **Auto-Import**: `auto-import.ts` imports barrel exports, triggering self-registration
4. **Registry**: In-memory registry stores all registered tools/prompts
5. **Framework**: Loads from registry instead of filesystem (bundle-friendly!)

## 🎯 **Current Tools**

- **`get_branch_comparison`** - Get structured diff data from the current workspace branch review
- **`submit_bulk_ai_comments`** - Submit multiple AI-generated comments at once
- **`list_comments`** - List all existing comments with their status
- **`edit_comment`** - Edit an existing comment by ID
- **`delete_comment`** - Delete an existing comment by ID

## 📋 **Current Prompts**

- **`code_review`** - Comprehensive code review covering correctness, security, performance

## 🔧 **Configuration**

**Zero configuration required!** The extension automatically registers the MCP server with Cursor using the Extension API when `branchReview.mcp.enabled` is set to `true` in your VSCode settings.

## 🎉 **Benefits**

- **Drop-in/Drop-out**: Just add/remove files
- **No manual registry**: Tools register themselves
- **Bundle-friendly**: Works with any bundler
- **Type-safe**: Full TypeScript support
- **Minimal boilerplate**: Convention over configuration

Perfect for rapid development and easy maintenance! 🚀
