import * as vscode from 'vscode';
import { GitBranchManager } from '../git/GitBranchManager';
import { GitStatusChecker } from '../git/GitStatusChecker';
import { GitDiffExecutor } from '../diff/GitDiffExecutor';
import { CommentStorage } from '../comments/CommentStorage';

/**
 * Factory for creating and wiring all extension services
 * Centralizes dependency injection and service configuration
 *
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
  static createServices(context: vscode.ExtensionContext) {
    // Create core Git services
    const gitBranchManager = new GitBranchManager();
    const gitStatusChecker = new GitStatusChecker();

    // Create main diff executor with simplified dependencies
    const gitDiffExecutor = new GitDiffExecutor(gitStatusChecker, gitBranchManager);

    // Create comment storage
    const commentStorage = new CommentStorage(context);

    return {
      gitBranchManager,
      gitStatusChecker,
      gitDiffExecutor,
      commentStorage,
    };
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
}
