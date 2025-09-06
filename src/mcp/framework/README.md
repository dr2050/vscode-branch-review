# MCP Framework - Self-Registering Tools & Prompts

A convention-over-configuration framework for MCP (Model Context Protocol) tools and prompts that works seamlessly with bundling.

## 🎯 Key Features

- **Self-Registration**: Tools and prompts register themselves when imported
- **Drop-in/Drop-out**: Just add/remove files - no central registry to maintain
- **Bundle-Friendly**: Works with Bun, webpack, esbuild, etc.
- **Convention over Configuration**: Minimal boilerplate

## 📁 Directory Structure

```
src/mcp/
├── framework/              # Framework core
│   ├── index.ts           # Main exports
│   ├── core.ts            # Framework logic
│   ├── registry.ts        # In-memory registry
│   ├── auto-register.ts   # Registration helpers
│   └── auto-import.ts     # Auto-imports all tools/prompts
├── tools/                 # MCP tools (self-registering)
│   ├── index.ts           # Barrel export (add tools here!)
│   └── my_tool/
│       ├── config.ts      # Tool config + self-registration
│       └── handler.ts     # Tool handler
├── prompts/               # MCP prompts (self-registering)
│   ├── index.ts           # Barrel export (add prompts here!)
│   └── my_prompt.ts       # Prompt + self-registration
└── integration.ts         # VSCode integration
```

## 🔧 Adding a New Tool

1. **Create tool directory**: `src/mcp/tools/my_tool/`

2. **Create config.ts**:
```typescript
import { registerTool } from '../../framework/auto-register';
import handler from './handler';

const config = {
  description: 'My awesome tool description',
  inputSchema: {
    type: 'object',
    properties: {
      input: { type: 'string', description: 'Input parameter' }
    },
    required: ['input']
  }
};

// Self-register this tool
registerTool('my_tool', config, handler);

export default config;
```

3. **Create handler.ts**:
```typescript
import { McpContext } from '../../server-framework';

export default async function handler(args: any, context: McpContext): Promise<any> {
  // Your tool logic here
  return { result: 'success' };
}
```

4. **Add to barrel export**: Add one line to `src/mcp/tools/index.ts`:
```typescript
export * from './my_tool/config';
```

That's it! ✨

## 📝 Adding a New Prompt

1. **Create prompt file**: `src/mcp/prompts/my_prompt.ts`

2. **Self-registering prompt**:
```typescript
import { registerPrompt } from '../framework/auto-register';

const myPrompt = {
  description: 'My awesome prompt description',
  prompt: `You are an expert at...`
};

// Self-register this prompt
registerPrompt('my_prompt', myPrompt);

export default myPrompt;
```

3. **Add to barrel export**: Add one line to `src/mcp/prompts/index.ts`:
```typescript
export * from './my_prompt';
```

## 🚀 How It Works

1. **Self-Registration**: Each tool/prompt calls `registerTool()` or `registerPrompt()` when imported
2. **Barrel Exports**: `tools/index.ts` and `prompts/index.ts` export all tools/prompts
3. **Auto-Import**: `auto-import.ts` imports barrel exports, triggering self-registration
4. **Registry**: In-memory registry stores all registered tools/prompts
5. **Framework**: Loads from registry instead of filesystem (bundle-friendly!)

## ✨ Benefits

- **No manual registry**: Tools register themselves
- **Easy to add/remove**: Just add/remove files + one import line
- **Bundle-friendly**: No filesystem dependencies
- **Type-safe**: Full TypeScript support
- **Convention over configuration**: Minimal boilerplate
