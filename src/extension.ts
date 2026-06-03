import * as vscode from 'vscode';
import * as path from 'path';
import { ServiceFactory } from './services';
import { ReviewPanel } from './ui';
import { WorkspaceHashGenerator } from './shared';
import { setupWorkspaceFileWatcher } from './workspaceFileWatcher';
import {
  createStartReviewCommand,
  createSubmitCommentsCommand,
  createClearCommentsCommand,
} from './commands';

// Module-level variable to track MCP server registration
let mcpServerName: string | undefined;

export async function activate(context: vscode.ExtensionContext) {
  try {
    // Get workspace root for file-based storage
    const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;

    if (!workspaceRoot) {
      throw new Error('Branch Review extension requires a workspace folder to be open');
    }

    // Create all services with file-based storage for consistency with MCP server
    const services = ServiceFactory.createStandaloneServices(workspaceRoot, context.extensionPath);

    let currentReviewPanel: ReviewPanel | undefined;

    // Set up file watcher for comment storage
    const fileWatcher = setupCommentFileWatcher(workspaceRoot, () => {
      // Refresh comments in the current review panel when file changes
      if (currentReviewPanel) {
        currentReviewPanel.loadComments();
      }
    });
    context.subscriptions.push(fileWatcher);

    const workspaceFileWatcher = setupWorkspaceFileWatcher(workspaceRoot, () => {
      const panel = currentReviewPanel;
      if (panel) {
        return panel.refreshDiff().catch(error => {
          panel.showError(`Failed to refresh diff: ${error}`);
        });
      }
    });
    context.subscriptions.push(workspaceFileWatcher);

    // Helper functions for panel management
    const getCurrentReviewPanel = () => currentReviewPanel;
    const setCurrentReviewPanel = (panel: ReviewPanel | undefined) => {
      currentReviewPanel = panel;
    };

    // Register commands using the service factory
    const startReviewCommand = await createStartReviewCommand(
      context,
      services.gitStatusChecker,
      services.gitBranchManager,
      services.gitDiffExecutor,
      services.commentStorage,
      getCurrentReviewPanel,
      setCurrentReviewPanel
    );

    const submitCommentsCommand = await createSubmitCommentsCommand(
      services.gitBranchManager,
      services.gitDiffExecutor,
      services.gitStatusChecker,
      services.commentStorage,
      getCurrentReviewPanel
    );

    const clearCommentsCommand = await createClearCommentsCommand(services.commentStorage);

    context.subscriptions.push(startReviewCommand, submitCommentsCommand, clearCommentsCommand);

    // Register MCP server using Cursor Extension API
    const config = vscode.workspace.getConfiguration('branchReview');
    const mcpEnabled = config.get<boolean>('mcp.enabled', false);

    if (mcpEnabled) {
      await registerMCPServer(context);
    }

    async function registerMCPServer(context: vscode.ExtensionContext) {
      try {
        // Get workspace root
        const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        if (!workspaceRoot) {
          console.log('[MCP] No workspace folder found, skipping MCP registration');
          return;
        }

        // Generate unique server name for this workspace
        mcpServerName = WorkspaceHashGenerator.generateMCPServerName(workspaceRoot);

        // Path to the standalone MCP server script (will be compiled to JS)
        const mcpServerPath = path.join(
          context.extensionPath,
          'out',
          'mcp',
          'standalone-server.js'
        );

        // Register MCP server with Cursor
        if (vscode.cursor?.mcp?.registerServer) {
          vscode.cursor.mcp.registerServer({
            name: mcpServerName,
            server: {
              command: 'node',
              args: [mcpServerPath],
              env: {
                WORKSPACE_ROOT: workspaceRoot,
                EXTENSION_PATH: context.extensionPath,
              },
            },
          });

          console.log(`[MCP] Registered server: ${mcpServerName} for workspace: ${workspaceRoot}`);
        } else {
          console.log('[MCP] Cursor Extension API not available');
        }
      } catch (error) {
        console.error('[MCP] Failed to register MCP server:', error);
      }
    }
  } catch (error) {
    throw error;
  }
}

/**
 * Set up file watcher for comment storage file to enable real-time UI updates
 */
function setupCommentFileWatcher(workspaceRoot: string, onCommentsChanged: () => void) {
  const filename = WorkspaceHashGenerator.generateStorageFilename(workspaceRoot);
  const storageFilePath = path.join(workspaceRoot, '.vscode', filename);

  // Create file watcher
  const watcher = vscode.workspace.createFileSystemWatcher(storageFilePath);

  // Watch for file changes (create, change, delete)
  watcher.onDidCreate(() => {
    console.log('[FileWatcher] Comment storage file created, refreshing UI');
    onCommentsChanged();
  });

  watcher.onDidChange(() => {
    console.log('[FileWatcher] Comment storage file changed, refreshing UI');
    onCommentsChanged();
  });

  watcher.onDidDelete(() => {
    console.log('[FileWatcher] Comment storage file deleted, refreshing UI');
    onCommentsChanged();
  });

  return watcher;
}

export function deactivate() {
  // Unregister MCP server if it was registered
  if (mcpServerName && vscode.cursor?.mcp?.unregisterServer) {
    try {
      vscode.cursor.mcp.unregisterServer(mcpServerName);
      console.log(`[MCP] Unregistered server: ${mcpServerName}`);
    } catch (error) {
      console.error('[MCP] Failed to unregister MCP server:', error);
    }
  }
}
