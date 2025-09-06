import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';
import * as vscode from 'vscode';
import { simpleGit, SimpleGit } from 'simple-git';
import { GitBranchManager, GitStatusChecker, GitDiffExecutor } from '../../src/services';
import { WebviewRenderer } from '../../src/ui/webviewRenderer';

/**
 * Test helper for creating real git repositories and testing actual extension behavior
 * No mocks - tests the real user workflow end-to-end
 */

export function createGitServices() {
  const gitBranchManager = new GitBranchManager();
  const gitStatusChecker = new GitStatusChecker();
  const gitDiffExecutor = new GitDiffExecutor(gitStatusChecker, gitBranchManager);

  return { gitBranchManager, gitStatusChecker, gitDiffExecutor };
}

export function createMockContext(): vscode.ExtensionContext {
  return {
    subscriptions: [],
    workspaceState: {
      get: jest.fn(),
      update: jest.fn(),
      keys: jest.fn(() => []),
    },
    globalState: {
      get: jest.fn(),
      update: jest.fn(),
      setKeysForSync: jest.fn(),
      keys: jest.fn(() => []),
    },
    extensionPath: '/mock/extension/path',
    extensionUri: { scheme: 'file', path: '/mock/extension/path' } as vscode.Uri,
    environmentVariableCollection: {} as any,
    asAbsolutePath: jest.fn((relativePath: string) => `/mock/extension/path/${relativePath}`),
    storageUri: { scheme: 'file', path: '/mock/storage' } as vscode.Uri,
    storagePath: '/mock/storage',
    globalStorageUri: { scheme: 'file', path: '/mock/global/storage' } as vscode.Uri,
    globalStoragePath: '/mock/global/storage',
    logUri: { scheme: 'file', path: '/mock/log' } as vscode.Uri,
    logPath: '/mock/log',
    extensionMode: 1, // vscode.ExtensionMode.Test
    extension: {} as vscode.Extension<any>,
    secrets: {} as any,
    languageModelAccessInformation: {} as any,
  } as vscode.ExtensionContext;
}
export class TestGitRepo {
  private tempDir: string = '';
  private git!: SimpleGit;

  constructor(tempDir?: string) {
    if (tempDir) {
      this.tempDir = tempDir;
      this.git = simpleGit(tempDir);
    }
  }

  async setup(): Promise<string> {
    if (!this.tempDir) {
      // Create temporary directory
      this.tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'branch-review-test-'));
      this.git = simpleGit(this.tempDir);
    }

    // Initialize git repo
    await this.git.init();
    await this.git.addConfig('user.name', 'Test User');
    await this.git.addConfig('user.email', 'test@example.com');

    return this.tempDir;
  }

  getWorkspaceRoot(): string {
    return this.tempDir;
  }

  async cleanup(): Promise<void> {
    if (this.tempDir) {
      await fs.rm(this.tempDir, { recursive: true, force: true });
    }
  }

  async createFile(filePath: string, content: string): Promise<void> {
    const fullPath = path.join(this.tempDir, filePath);
    const dir = path.dirname(fullPath);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(fullPath, content);
  }

  async commit(message: string): Promise<void> {
    await this.git.add('.');
    await this.git.commit(message);
  }

  async createBranch(branchName: string): Promise<void> {
    await this.git.checkoutLocalBranch(branchName);
  }

  async switchToBranch(branchName: string): Promise<void> {
    await this.git.checkout(branchName);
  }

  async createOrphanBranch(branchName: string): Promise<void> {
    await this.git.raw(['checkout', '--orphan', branchName]);
    await this.git.raw(['rm', '-rf', '.']);
  }

  async init(): Promise<void> {
    await this.setup();
  }

  async createFileWithCommittedContent(filePath: string, content: string): Promise<void> {
    await this.createFile(filePath, content);
    await this.commit(`Add ${filePath}`);
  }

  async modifyFile(filePath: string, newContent: string): Promise<void> {
    await this.createFile(filePath, newContent);
  }
}

/**
 * Test the actual extension behavior end-to-end - callback version
 */
export async function testExtensionBehavior(
  testCallback: (testRepo: TestGitRepo, gitService: any, webviewRenderer: any) => Promise<void>
): Promise<void>;

/**
 * Test the actual extension behavior end-to-end - direct version
 */
export async function testExtensionBehavior(
  workspaceRoot: string,
  baseBranch?: string
): Promise<{ diff: any; html: string }>;

export async function testExtensionBehavior(
  callbackOrWorkspaceRoot:
    | ((testRepo: TestGitRepo, gitService: any, webviewRenderer: any) => Promise<void>)
    | string,
  baseBranch: string = 'main'
): Promise<void | { diff: any; html: string }> {
  // If first argument is a function, use callback pattern
  if (typeof callbackOrWorkspaceRoot === 'function') {
    const testCallback = callbackOrWorkspaceRoot;
    const testRepo = new TestGitRepo();
    await testRepo.init();

    try {
      const { gitBranchManager, gitDiffExecutor } = createGitServices();

      // Create a mock webview panel (minimal mock just for rendering)
      const mockPanel = {
        webview: {
          asWebviewUri: (uri: any) => uri.toString(),
        },
      } as any;

      // The WebviewRenderer looks for files in extensionPath/out/webview/
      // In tests, we need to point to the project root where out/webview/ exists
      const projectRoot = process.cwd().endsWith('/tests')
        ? process.cwd().replace('/tests', '')
        : process.cwd();

      const mockContext = {
        extensionPath: projectRoot,
      } as any;

      // Create a webview renderer with helper methods
      const renderer = new WebviewRenderer(mockPanel, mockContext, 'src/webview');
      const webviewRenderer = Object.assign(renderer, {
        renderDiffView: async (diff: any) => {
          return renderer.renderWebviewHtml({
            currentBranch: await gitBranchManager.getCurrentBranch(testRepo.getWorkspaceRoot()),
            baseBranch: 'main',
            diff,
            allBranches: ['main', 'feature'],
            diffStats: { added: 0, removed: 0 },
          });
        },
      });

      // Add helper method for tests
      const gitServiceWithHelpers = Object.assign(gitDiffExecutor, {
        generateDiffFromMain: (workspaceRoot: string) =>
          gitDiffExecutor.generateDiffFromBranch(workspaceRoot, 'main'),
        getCurrentBranch: (workspaceRoot: string) =>
          gitBranchManager.getCurrentBranch(workspaceRoot),
      });

      await testCallback(testRepo, gitServiceWithHelpers, webviewRenderer);
    } finally {
      await testRepo.cleanup();
    }
  } else {
    // Direct pattern - workspaceRoot provided
    const workspaceRoot = callbackOrWorkspaceRoot;
    const { gitBranchManager, gitDiffExecutor } = createGitServices();

    // Get the actual diff that the extension would generate
    const diff = await gitDiffExecutor.generateDiffFromBranch(workspaceRoot, baseBranch);

    // Create a mock webview panel (minimal mock just for rendering)
    const mockPanel = {
      webview: {
        asWebviewUri: (uri: any) => {
          // Handle undefined URIs gracefully in tests
          if (!uri) {
            return { toString: () => 'mock://webview/resource' };
          }
          return { toString: () => (uri.toString ? uri.toString() : 'mock://webview/resource') };
        },
      },
    } as any;

    // The WebviewRenderer looks for files in extensionPath/out/webview/
    // In tests, we need to point to the project root where out/webview/ exists
    const projectRoot = process.cwd().endsWith('/tests')
      ? process.cwd().replace('/tests', '')
      : process.cwd();

    const mockContext = {
      extensionPath: projectRoot,
    } as any;

    // Render the actual HTML that users would see using the REAL WebviewRenderer
    const renderer = new WebviewRenderer(mockPanel, mockContext, 'src/webview');
    const html = renderer.renderWebviewHtml({
      currentBranch: await gitBranchManager.getCurrentBranch(workspaceRoot),
      baseBranch,
      diff,
      allBranches: ['main', 'feature'],
      diffStats: { added: 0, removed: 0 },
    });

    return { diff, html };
  }
}
