import * as vscode from 'vscode';
import { GitBranchManager } from '../git/GitBranchManager';
import { GitStatusChecker } from '../git/GitStatusChecker';
import { UnTrackedFileDetector } from '../git/UnTrackedFileDetector';
import { GitDiffExecutor } from '../diff/GitDiffExecutor';
import { CommentStorage } from '../comments/CommentStorage';
import { MCPCommentProcessor } from '../ai/MCPCommentProcessor';
import { VSCodeStorageProvider, FileStorageProvider, StorageProvider } from '../abstractions';

/**
 * Factory for creating and wiring all extension services
 * Centralizes dependency injection and service configuration
 cally*
 * 🤖 AI GUIDANCE:
 * - This is the ONLY place to create services - NEVER use 'new' elsewhere
 * - When adding services: 1) Create service, 2) Wire dependencies, 3) Return in object
 * - Keep services focused - if you need a new service, create a separate class
 * - Follow the pattern: create → wire → return
 */
export class ServiceFactory {
  /**
   * Create all services with proper dependency injection
   */
  static createServices(context: vscode.ExtensionContext | StorageProvider) {
    // Create core Git services
    const gitBranchManager = new GitBranchManager();
    const gitStatusChecker = new GitStatusChecker();
    const unTrackedFileDetector = new UnTrackedFileDetector(gitStatusChecker);

    // Create main diff executor with untracked file support
    const gitDiffExecutor = new GitDiffExecutor(
      gitStatusChecker,
      gitBranchManager,
      unTrackedFileDetector
    );

    // Create storage provider based on context type
    const storageProvider = this.createStorageProvider(context);

    // Create comment storage
    const commentStorage = new CommentStorage(storageProvider);

    // Create MCP comment processor
    const mcpCommentProcessor = new MCPCommentProcessor(
      commentStorage,
      gitBranchManager,
      '', // workspaceRoot will be set by ReviewPanel
      () => {} // Placeholder - will be updated by ReviewPanel
    );

    return {
      gitBranchManager,
      gitStatusChecker,
      unTrackedFileDetector,
      gitDiffExecutor,
      commentStorage,
      mcpCommentProcessor,
    };
  }

  /**
   * Create appropriate storage provider based on context type
   */
  private static createStorageProvider(
    context: vscode.ExtensionContext | StorageProvider
  ): StorageProvider {
    // If it's already a StorageProvider, return it directly
    if ('get' in context && 'update' in context) {
      return context as StorageProvider;
    }

    // Otherwise, it's a VSCode context - wrap it
    const vscodeContext = context as vscode.ExtensionContext;
    return new VSCodeStorageProvider(vscodeContext.globalState);
  }

  /**
   * Create services for testing with optional overrides
   */
  static createTestServices(
    context: vscode.ExtensionContext,
    overrides: Partial<ReturnType<typeof ServiceFactory.createServices>> = {}
  ) {
    const services = ServiceFactory.createServices(context);
    return { ...services, ...overrides };
  }

  /**
   * Create services for standalone environments (MCP server)
   */
  static createStandaloneServices(workspaceRoot: string, extensionPath?: string) {
    const storageProvider = new FileStorageProvider(workspaceRoot, extensionPath);
    return ServiceFactory.createServices(storageProvider);
  }
}
