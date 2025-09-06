# AI Integration for Branch Review

This document explains how to use the AI-powered code review feature that allows Cursor chat to analyze your branch changes and provide inline comments.

## How It Works

1. **Branch Review Extension** automatically registers an MCP server with Cursor using the Extension API
2. **Cursor Chat** connects to the MCP server via stdio transport to read changes and submit comments
3. **AI analyzes** the code and submits review comments directly to the extension
4. **Comments appear** in the Branch Review extension with "🤖 AI" as the author
5. **Multi-Instance Support**: Each workspace gets its own dedicated MCP server instance

## Setup Instructions

### 1. Enable MCP Integration

- Open VS Code Settings (`Cmd+,` / `Ctrl+,`)
- Search: "Branch Review MCP"
- Ensure "Branch Review › MCP › Enabled" is checked (enabled by default)
- The MCP server will automatically register with Cursor when you open a workspace

### 2. Start AI Review

1. Open Branch Review in VS Code (`Cmd+Shift+R` / `Ctrl+Shift+R`)
2. In Cursor chat, type: `branch ai review`
3. The AI will read your files directly using git commands and add inline comments

**No manual configuration needed!** The extension automatically registers the MCP server with Cursor using the Extension API. Each workspace gets its own dedicated MCP server instance to avoid conflicts.

## Available AI Prompts

The extension provides three specialized review prompts:

- **`branch_review`**: Comprehensive code review with bug detection and improvements
- **`security_review`**: Security-focused analysis for vulnerabilities
- **`performance_review`**: Performance optimization suggestions

## Available MCP Tools

### `get_branch_comparison`
Returns the current branch comparison state from the Branch Review extension.

**Parameters:**
- `workspaceRoot` (required): The workspace root path to identify which project to get the diff from

**Response includes:**
- Current branch name
- Base branch name (from dropdown selection)
- Structured diff data with file changes and line-by-line modifications
- Files changed count and statistics

### `submit_bulk_ai_comments`
Submits multiple AI comments at once (can be used for single comments too).

**Parameters:**
- `comments`: Array of comment objects with `filePath`, `startLine`, `endLine`, `text`

## Architecture

The implementation follows a modern Cursor Extension API-based MCP architecture:

### Extension Side
- **Automatic Registration**: Uses Cursor Extension API to register MCP servers automatically
- **Workspace-Aware**: Each workspace gets its own unique MCP server instance
- **File-Based Storage**: Uses workspace-specific file storage for comment persistence
- **Real-Time Updates**: File watchers enable real-time UI updates when MCP server modifies comments

### Standalone MCP Server
- **Stdio Transport**: Uses standard stdio transport for MCP communication
- **Per-Workspace Instances**: Each workspace runs its own dedicated server process
- **Zero Configuration**: No manual setup required - automatically registered by extension
- **Service Integration**: Full access to extension services via standalone service factory

## Example AI Review

```
🐛 **Potential Bug**: This variable `result` is used before being initialized on line 15.
Consider initializing it with a default value.

⚡ **Performance**: The nested loop on lines 20-25 creates O(n²) complexity.
Consider using a Map for O(1) lookups instead.

💡 **Suggestion**: Add error handling for the async operation on line 30
to gracefully handle network failures.
```

## Troubleshooting

### MCP Server Not Registering
- **Check MCP is enabled**: Ensure "Branch Review › MCP › Enabled" is checked in VS Code settings
- **Reload VS Code window**: Press `Cmd+Shift+P` / `Ctrl+Shift+P` → "Developer: Reload Window"
- **Check extension console**: Look for MCP registration messages in VS Code Developer Console

### Cursor Can't Find Tools
- **Verify MCP is enabled**: Check "Branch Review › MCP › Enabled" in VS Code settings
- **Restart Cursor**: Close and reopen Cursor after enabling MCP
- **Check workspace**: Ensure you have a workspace folder open (MCP requires a workspace)

### Comments Not Appearing
- **Check extension console**: Look for error messages in VS Code Developer Console
- **Verify Branch Review is open**: The extension must be actively showing a diff
- **Check comment format**: Ensure AI is using the correct `submit_bulk_ai_comments` tool
- **File permissions**: Ensure VS Code can write to `.vscode/` directory in your workspace

### Multiple Workspace Issues
- **Each workspace is independent**: Each workspace gets its own MCP server instance
- **Workspace-specific storage**: Comments are stored per-workspace in `.vscode/` directory
- **Server conflicts**: Multiple workspaces won't conflict - each has unique server name

## Technical Details

### Cursor Extension API Integration

Branch Review uses the modern Cursor Extension API for MCP server registration:

```typescript
// Extension automatically registers MCP server
vscode.cursor.mcp.registerServer({
  name: `branch-review-${workspaceHash}`,
  server: {
    command: 'node',
    args: [mcpServerPath],
    env: {
      WORKSPACE_ROOT: workspaceRoot,
      EXTENSION_PATH: context.extensionPath,
    },
  },
});
```

### Stdio Transport Protocol

The MCP server uses standard stdio transport for communication:

**Server Startup:**
```bash
node out/mcp/standalone-server.js
# Environment variables:
# WORKSPACE_ROOT=/path/to/workspace
# EXTENSION_PATH=/path/to/extension
```

**MCP Tools Available:**
- `get_branch_comparison`: Get current branch comparison state
- `submit_bulk_ai_comments`: Submit AI comments
- `list_comments`: List existing comments
- `create_comment`: Create single comment
- `edit_comment`: Edit existing comment
- `delete_comment`: Delete comment

### Why Cursor Extension API Instead of HTTP?

- **✅ Zero Configuration**: No manual MCP configuration required
- **✅ Automatic Registration**: Extension handles all setup
- **✅ Per-Workspace Isolation**: Each workspace gets unique server instance
- **✅ Standard Transport**: Uses stdio transport like other MCP servers
- **✅ No Port Conflicts**: No need to manage ports across multiple instances
- **✅ Secure**: No network exposure, all communication via stdio

## Configuration Reference

### Extension Settings

- **`branchReview.mcp.enabled`**: Enable MCP (Model Context Protocol) server functionality for AI integration with Cursor (default: `true`)

### Automatic MCP Registration

The extension automatically handles all MCP configuration:

- **Server Registration**: Uses Cursor Extension API to register MCP server automatically
- **Workspace Isolation**: Each workspace gets a unique server name (e.g., `branch-review-a1b2c3d4`)
- **File-Based Storage**: Comments stored in workspace-specific files (`.vscode/branchReviewComments-{hash}.json`)
- **Real-Time Updates**: File watchers enable immediate UI updates when MCP server modifies comments

### Storage Files

The extension creates these files in your workspace `.vscode/` directory:
- `branchReviewComments-{hash}.json`: Comment storage for this workspace
- `branch-review-notifications.json`: Real-time update notifications
- `branchReviewBaseBranch-{hash}.json`: Selected base branch persistence

These files are workspace-specific and safe to commit or ignore as needed.
