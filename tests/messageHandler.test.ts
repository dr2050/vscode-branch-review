import { MessageHandler } from '../src/ui/messageHandler';
import { GitBranchManager, GitDiffExecutor, GitStatusChecker } from '../src/services';
import { CommentStorage } from '../src/services';
import { WEBVIEW_COMMANDS } from '../src/services/constants';
import * as vscode from 'vscode';

// Mock vscode module
jest.mock('vscode', () => ({
  commands: {
    executeCommand: jest.fn(),
  },
  workspace: {
    workspaceFolders: [
      {
        uri: { fsPath: '/mock/workspace' },
      },
    ],
  },
  Uri: {
    joinPath: jest.fn(),
  },
  window: {
    showTextDocument: jest.fn(),
  },
  Position: jest.fn(),
  Selection: jest.fn(),
  Range: jest.fn(),
}));

describe('MessageHandler - Submit Comments', () => {
  let messageHandler: MessageHandler;
  let mockGitBranchManager: jest.Mocked<GitBranchManager>;
  let mockGitDiffExecutor: jest.Mocked<GitDiffExecutor>;
  let mockCommentStorage: jest.Mocked<CommentStorage>;
  let mockReviewPanel: any;
  let mockUpdateCurrentDiff: jest.Mock;
  let mockLoadReviewContent: jest.Mock;
  let mockGetCurrentDiff: jest.Mock;

  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();

    // Create mock services
    mockGitBranchManager = {
      getCurrentBranch: jest.fn(),
      getMainBranch: jest.fn(),
    } as any;

    mockGitDiffExecutor = {
      generateDiffFromBranch: jest.fn(),
    } as any;

    // Create mock CommentStorage
    mockCommentStorage = {
      addComment: jest.fn(),
      updateComment: jest.fn(),
      deleteComment: jest.fn(),
      getValidCommentsForDiff: jest.fn(),
      createCommentAnchor: jest.fn(),
    } as any;

    // Create mock ReviewPanel
    mockReviewPanel = {
      postMessage: jest.fn(),
      getCurrentBaseBranch: jest.fn().mockReturnValue('main'),
      showError: jest.fn(),
    };

    // Create mock functions
    mockUpdateCurrentDiff = jest.fn();
    mockLoadReviewContent = jest.fn();
    mockGetCurrentDiff = jest.fn().mockReturnValue([]);

    // Create MessageHandler instance
    messageHandler = new MessageHandler(
      mockGitBranchManager,
      mockGitDiffExecutor,
      mockCommentStorage,
      mockReviewPanel,
      '/mock/workspace',
      mockUpdateCurrentDiff,
      mockLoadReviewContent,
      mockGetCurrentDiff
    );
  });

  describe('submitComments command handling', () => {
    test('should handle submitComments webview command successfully', async () => {
      // Arrange
      const submitCommentsMessage = {
        command: WEBVIEW_COMMANDS.SUBMIT_COMMENTS,
        comments: [
          { id: 'comment-1', text: 'Test comment 1' },
          { id: 'comment-2', text: 'Test comment 2' },
        ],
        timestamp: new Date().toISOString(),
      };

      // Mock vscode.commands.executeCommand to resolve successfully
      (vscode.commands.executeCommand as jest.Mock).mockResolvedValue(undefined);

      // Act
      await messageHandler.handleMessage(submitCommentsMessage);

      // Assert
      expect(vscode.commands.executeCommand).toHaveBeenCalledWith('branchReview.submitComments');
      expect(vscode.commands.executeCommand).toHaveBeenCalledTimes(1);
    });

    test('should handle submitComments command without additional data', async () => {
      // Arrange
      const submitCommentsMessage = {
        command: WEBVIEW_COMMANDS.SUBMIT_COMMENTS,
      };

      // Mock vscode.commands.executeCommand to resolve successfully
      (vscode.commands.executeCommand as jest.Mock).mockResolvedValue(undefined);

      // Act
      await messageHandler.handleMessage(submitCommentsMessage);

      // Assert
      expect(vscode.commands.executeCommand).toHaveBeenCalledWith('branchReview.submitComments');
      expect(vscode.commands.executeCommand).toHaveBeenCalledTimes(1);
    });

    test('should handle submitComments command execution failure gracefully', async () => {
      // Arrange
      const submitCommentsMessage = {
        command: WEBVIEW_COMMANDS.SUBMIT_COMMENTS,
      };

      const commandError = new Error('Failed to execute submit comments command');
      (vscode.commands.executeCommand as jest.Mock).mockRejectedValue(commandError);

      // Spy on console.error to verify error handling
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      // Act
      await messageHandler.handleMessage(submitCommentsMessage);

      // Assert - MessageHandler should catch the error and log it, not re-throw
      expect(vscode.commands.executeCommand).toHaveBeenCalledWith('branchReview.submitComments');
      expect(vscode.commands.executeCommand).toHaveBeenCalledTimes(1);
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        '[MessageHandler.handleMessage] Error:',
        'Failed to execute submit comments command',
        {
          context: {
            component: 'MessageHandler',
            operation: 'handleMessage',
            details: { command: 'submitComments' },
          },
          error: commandError,
          stack: expect.any(String),
        }
      );
      expect(mockReviewPanel.showError).toHaveBeenCalledWith(
        'Failed to handle message: Failed to execute submit comments command'
      );

      // Cleanup
      consoleErrorSpy.mockRestore();
    });

    test('should not confuse submitComments with other commands', async () => {
      // Arrange - Test that other commands don't trigger submitComments
      const addCommentMessage = {
        command: WEBVIEW_COMMANDS.ADD_COMMENT,
        data: {
          filePath: 'test.js',
          startLine: 1,
          endLine: 1,
          text: 'Test comment',
          codeSnippet: 'console.log("test");',
        },
      };

      // Mock dependencies for add comment
      mockGitBranchManager.getCurrentBranch.mockResolvedValue('feature-branch');
      mockCommentStorage.createCommentAnchor.mockReturnValue({
        baseBranch: 'main',
        currentBranch: 'feature-branch',
        lineContent: 'console.log("test");',
        contextLines: {
          before: [],
          after: [],
        },
        originalLineNumbers: {
          start: 1,
          end: 1,
        },
      });
      mockCommentStorage.getValidCommentsForDiff.mockReturnValue([]);
      mockGetCurrentDiff.mockReturnValue([
        {
          filePath: 'test.js',
          status: 'modified',
          oldContent: '',
          newContent: 'console.log("test");',
        },
      ]);

      // Act
      await messageHandler.handleMessage(addCommentMessage);

      // Assert - submitComments command should NOT be called
      expect(vscode.commands.executeCommand).not.toHaveBeenCalledWith(
        'branchReview.submitComments'
      );
      expect(mockCommentStorage.addComment).toHaveBeenCalled();
    });

    test('should handle unknown commands gracefully without calling submitComments', async () => {
      // Arrange
      const unknownMessage = {
        command: 'unknownCommand',
      };

      // Spy on console.warn to verify it's called for unknown commands
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

      // Act
      await messageHandler.handleMessage(unknownMessage);

      // Assert
      expect(vscode.commands.executeCommand).not.toHaveBeenCalled();
      expect(consoleSpy).toHaveBeenCalledWith('Unknown webview command:', 'unknownCommand');

      // Cleanup
      consoleSpy.mockRestore();
    });
  });

  describe('regression prevention', () => {
    test('should ensure submitComments is properly registered in WEBVIEW_COMMANDS', () => {
      // This test ensures that the WEBVIEW_COMMANDS constant includes submitComments
      // If someone accidentally removes it, this test will fail
      expect(WEBVIEW_COMMANDS.SUBMIT_COMMENTS).toBe('submitComments');
      expect(typeof WEBVIEW_COMMANDS.SUBMIT_COMMENTS).toBe('string');
    });

    test('should verify MessageHandler has handleMessage method', () => {
      // Regression test to ensure the MessageHandler class structure is maintained
      expect(typeof messageHandler.handleMessage).toBe('function');
    });

    test('should verify submitComments case exists in switch statement', async () => {
      // This is an integration test that verifies the switch statement includes the submitComments case
      // If the case is missing, the command will fall through to the default case
      const submitCommentsMessage = {
        command: WEBVIEW_COMMANDS.SUBMIT_COMMENTS,
      };

      // Mock vscode.commands.executeCommand
      (vscode.commands.executeCommand as jest.Mock).mockResolvedValue(undefined);

      // Spy on console.warn to detect if it falls through to default case
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

      // Act
      await messageHandler.handleMessage(submitCommentsMessage);

      // Assert - should NOT log unknown command warning
      expect(consoleSpy).not.toHaveBeenCalledWith('Unknown webview command:', 'submitComments');
      expect(vscode.commands.executeCommand).toHaveBeenCalledWith('branchReview.submitComments');

      // Cleanup
      consoleSpy.mockRestore();
    });
  });
});
