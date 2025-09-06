import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { MessageHandler } from '../src/ui/MessageHandler';
import { CommentStorage, Comment, ServiceFactory } from '../src/services';
import { GitBranchManager, GitDiffExecutor } from '../src/services';
import { FileDiff } from '../src/services';

// Mock VSCode API
const mockContext = {
  globalState: {
    get: jest.fn(),
    update: jest.fn(),
  },
} as any;

const mockReviewPanel = {
  getCurrentBaseBranch: jest.fn().mockReturnValue('main'),
  postMessage: jest.fn(),
  showError: jest.fn(),
} as any;

describe('Comment Newline Preservation Fix', () => {
  let messageHandler: MessageHandler;
  let commentStorage: CommentStorage;
  let mockGitBranchManager: GitBranchManager;
  let mockGitDiffExecutor: GitDiffExecutor;
  let mockCurrentDiff: FileDiff[];

  beforeEach(() => {
    jest.clearAllMocks();

    // Setup mock storage with initial empty state
    const mockStorage: Comment[] = [];
    mockContext.globalState.get.mockReturnValue(mockStorage);
    mockContext.globalState.update.mockImplementation((key: string, value: Comment[]) => {
      mockStorage.length = 0;
      mockStorage.push(...value);
      return Promise.resolve();
    });

    const services = ServiceFactory.createServices(mockContext);
    commentStorage = services.commentStorage;
    mockGitBranchManager = {} as GitBranchManager;
    mockGitDiffExecutor = {} as GitDiffExecutor;

    mockCurrentDiff = [
      {
        filePath: 'test.js',
        status: 'modified' as const,
        oldContent: 'old content\nline 2\nline 3',
        newContent: 'new content\nline 2\nline 3',
        hunks: [],
      },
    ];

    const getCurrentDiff = () => mockCurrentDiff;
    const updateCurrentDiff = jest.fn();
    const loadReviewContent = async (
      currentBranch: string,
      baseBranch: string,
      diff: FileDiff[]
    ) => {
      // Mock implementation
    };

    messageHandler = new MessageHandler(
      mockGitBranchManager,
      mockGitDiffExecutor,
      commentStorage,
      mockReviewPanel,
      '/test/workspace',
      updateCurrentDiff,
      loadReviewContent,
      getCurrentDiff
    );
  });

  describe('Multi-line comment newline preservation', () => {
    it('should preserve single newlines in comment text', async () => {
      const textWithSingleNewlines = 'Line 1\nLine 2\nLine 3';

      const testComment: Comment = {
        id: 'test-single-newlines',
        filePath: 'test.js',
        startLine: 1,
        endLine: 1,
        text: 'Original text',
        codeSnippet: 'new content',
        timestamp: new Date().toISOString(),
        actor: 'user' as const,
        anchor: {
          baseBranch: 'main',
          currentBranch: 'feature',
          lineContent: 'new content',
          contextLines: { before: [], after: ['line 2', 'line 3'] },
          originalLineNumbers: { start: 1, end: 1 },
        },
        status: 'current',
      };

      commentStorage.addComment(testComment);

      const updateMessage = {
        command: 'updateComment',
        data: {
          commentId: 'test-single-newlines',
          text: textWithSingleNewlines,
        },
      };

      await messageHandler.handleMessage(updateMessage);

      const updatedComments = commentStorage.getAllComments();
      expect(updatedComments).toHaveLength(1);
      expect(updatedComments[0].text).toBe(textWithSingleNewlines);
      expect(updatedComments[0].text).toContain('\n');
      expect(updatedComments[0].text).not.toContain('\\n'); // Should not contain escaped newlines
    });

    it('should preserve multiple consecutive newlines', async () => {
      const textWithMultipleNewlines = 'Hello world!\n\n\nWhat are you doing?';

      const testComment: Comment = {
        id: 'test-multiple-newlines',
        filePath: 'test.js',
        startLine: 1,
        endLine: 1,
        text: 'Original text',
        codeSnippet: 'new content',
        timestamp: new Date().toISOString(),
        actor: 'user' as const,
        anchor: {
          baseBranch: 'main',
          currentBranch: 'feature',
          lineContent: 'new content',
          contextLines: { before: [], after: ['line 2', 'line 3'] },
          originalLineNumbers: { start: 1, end: 1 },
        },
        status: 'current',
      };

      commentStorage.addComment(testComment);

      const updateMessage = {
        command: 'updateComment',
        data: {
          commentId: 'test-multiple-newlines',
          text: textWithMultipleNewlines,
        },
      };

      await messageHandler.handleMessage(updateMessage);

      const updatedComments = commentStorage.getAllComments();
      expect(updatedComments).toHaveLength(1);
      expect(updatedComments[0].text).toBe(textWithMultipleNewlines);
      expect(updatedComments[0].text).toBe('Hello world!\n\n\nWhat are you doing?');
      expect(updatedComments[0].text).not.toContain('\\n\\n\\n'); // Should not contain escaped newlines
    });

    it('should preserve paragraph-style formatting with double newlines', async () => {
      const paragraphText =
        'First paragraph.\n\nSecond paragraph with more content.\n\nThird paragraph.';

      const testComment: Comment = {
        id: 'test-paragraphs',
        filePath: 'test.js',
        startLine: 1,
        endLine: 1,
        text: 'Original text',
        codeSnippet: 'new content',
        timestamp: new Date().toISOString(),
        actor: 'user' as const,
        anchor: {
          baseBranch: 'main',
          currentBranch: 'feature',
          lineContent: 'new content',
          contextLines: { before: [], after: ['line 2', 'line 3'] },
          originalLineNumbers: { start: 1, end: 1 },
        },
        status: 'current',
      };

      commentStorage.addComment(testComment);

      const updateMessage = {
        command: 'updateComment',
        data: {
          commentId: 'test-paragraphs',
          text: paragraphText,
        },
      };

      await messageHandler.handleMessage(updateMessage);

      const updatedComments = commentStorage.getAllComments();
      expect(updatedComments).toHaveLength(1);
      expect(updatedComments[0].text).toBe(paragraphText);

      // Verify specific paragraph structure
      const lines = updatedComments[0].text.split('\n');
      expect(lines).toHaveLength(5); // 3 paragraphs + 2 empty lines
      expect(lines[0]).toBe('First paragraph.');
      expect(lines[1]).toBe(''); // Empty line
      expect(lines[2]).toBe('Second paragraph with more content.');
      expect(lines[3]).toBe(''); // Empty line
      expect(lines[4]).toBe('Third paragraph.');
    });

    it('should preserve mixed whitespace characters (tabs, spaces, newlines)', async () => {
      const mixedWhitespaceText =
        'Line with\ttab\n  Line with spaces\n\n\tIndented line\n    Four spaces';

      const testComment: Comment = {
        id: 'test-mixed-whitespace',
        filePath: 'test.js',
        startLine: 1,
        endLine: 1,
        text: 'Original text',
        codeSnippet: 'new content',
        timestamp: new Date().toISOString(),
        actor: 'user' as const,
        anchor: {
          baseBranch: 'main',
          currentBranch: 'feature',
          lineContent: 'new content',
          contextLines: { before: [], after: ['line 2', 'line 3'] },
          originalLineNumbers: { start: 1, end: 1 },
        },
        status: 'current',
      };

      commentStorage.addComment(testComment);

      const updateMessage = {
        command: 'updateComment',
        data: {
          commentId: 'test-mixed-whitespace',
          text: mixedWhitespaceText,
        },
      };

      await messageHandler.handleMessage(updateMessage);

      const updatedComments = commentStorage.getAllComments();
      expect(updatedComments).toHaveLength(1);
      expect(updatedComments[0].text).toBe(mixedWhitespaceText);
      expect(updatedComments[0].text).toContain('\t'); // Tab preserved
      expect(updatedComments[0].text).toContain('  '); // Spaces preserved
      expect(updatedComments[0].text).toContain('\n'); // Newlines preserved
      expect(updatedComments[0].text).not.toContain('\\t'); // Not escaped
      expect(updatedComments[0].text).not.toContain('\\n'); // Not escaped
    });

    it('should preserve leading and trailing newlines', async () => {
      const textWithLeadingTrailing = '\n\nStarts with newlines\n\nEnds with newlines\n\n';

      const testComment: Comment = {
        id: 'test-leading-trailing',
        filePath: 'test.js',
        startLine: 1,
        endLine: 1,
        text: 'Original text',
        codeSnippet: 'new content',
        timestamp: new Date().toISOString(),
        actor: 'user' as const,
        anchor: {
          baseBranch: 'main',
          currentBranch: 'feature',
          lineContent: 'new content',
          contextLines: { before: [], after: ['line 2', 'line 3'] },
          originalLineNumbers: { start: 1, end: 1 },
        },
        status: 'current',
      };

      commentStorage.addComment(testComment);

      const updateMessage = {
        command: 'updateComment',
        data: {
          commentId: 'test-leading-trailing',
          text: textWithLeadingTrailing,
        },
      };

      await messageHandler.handleMessage(updateMessage);

      const updatedComments = commentStorage.getAllComments();
      expect(updatedComments).toHaveLength(1);
      expect(updatedComments[0].text).toBe(textWithLeadingTrailing);
      expect(updatedComments[0].text.startsWith('\n\n')).toBe(true);
      expect(updatedComments[0].text.endsWith('\n\n')).toBe(true);
    });
  });

  describe('Edge cases and regression tests', () => {
    it('should handle single-line comments without newlines (regression test)', async () => {
      const singleLineText = 'This is a single line comment without any newlines';

      const testComment: Comment = {
        id: 'test-single-line',
        filePath: 'test.js',
        startLine: 1,
        endLine: 1,
        text: 'Original text',
        codeSnippet: 'new content',
        timestamp: new Date().toISOString(),
        actor: 'user' as const,
        anchor: {
          baseBranch: 'main',
          currentBranch: 'feature',
          lineContent: 'new content',
          contextLines: { before: [], after: ['line 2', 'line 3'] },
          originalLineNumbers: { start: 1, end: 1 },
        },
        status: 'current',
      };

      commentStorage.addComment(testComment);

      const updateMessage = {
        command: 'updateComment',
        data: {
          commentId: 'test-single-line',
          text: singleLineText,
        },
      };

      await messageHandler.handleMessage(updateMessage);

      const updatedComments = commentStorage.getAllComments();
      expect(updatedComments).toHaveLength(1);
      expect(updatedComments[0].text).toBe(singleLineText);
      expect(updatedComments[0].text).not.toContain('\n');
    });

    it('should handle code-like content with newlines', async () => {
      const codeContent = 'function example() {\n  console.log("Hello");\n  return true;\n}';

      const testComment: Comment = {
        id: 'test-code-content',
        filePath: 'test.js',
        startLine: 1,
        endLine: 1,
        text: 'Original text',
        codeSnippet: 'new content',
        timestamp: new Date().toISOString(),
        actor: 'user' as const,
        anchor: {
          baseBranch: 'main',
          currentBranch: 'feature',
          lineContent: 'new content',
          contextLines: { before: [], after: ['line 2', 'line 3'] },
          originalLineNumbers: { start: 1, end: 1 },
        },
        status: 'current',
      };

      commentStorage.addComment(testComment);

      const updateMessage = {
        command: 'updateComment',
        data: {
          commentId: 'test-code-content',
          text: codeContent,
        },
      };

      await messageHandler.handleMessage(updateMessage);

      const updatedComments = commentStorage.getAllComments();
      expect(updatedComments).toHaveLength(1);
      expect(updatedComments[0].text).toBe(codeContent);

      // Verify code structure is preserved
      const lines = updatedComments[0].text.split('\n');
      expect(lines[0]).toBe('function example() {');
      expect(lines[1]).toBe('  console.log("Hello");');
      expect(lines[2]).toBe('  return true;');
      expect(lines[3]).toBe('}');
    });

    it('should handle special characters with newlines', async () => {
      const specialCharsText =
        'Special chars: @#$%^&*()\nWith "quotes" and \'apostrophes\'\nAnd unicode: 🚀 ✨ 💻';

      const testComment: Comment = {
        id: 'test-special-chars',
        filePath: 'test.js',
        startLine: 1,
        endLine: 1,
        text: 'Original text',
        codeSnippet: 'new content',
        timestamp: new Date().toISOString(),
        actor: 'user' as const,
        anchor: {
          baseBranch: 'main',
          currentBranch: 'feature',
          lineContent: 'new content',
          contextLines: { before: [], after: ['line 2', 'line 3'] },
          originalLineNumbers: { start: 1, end: 1 },
        },
        status: 'current',
      };

      commentStorage.addComment(testComment);

      const updateMessage = {
        command: 'updateComment',
        data: {
          commentId: 'test-special-chars',
          text: specialCharsText,
        },
      };

      await messageHandler.handleMessage(updateMessage);

      const updatedComments = commentStorage.getAllComments();
      expect(updatedComments).toHaveLength(1);
      expect(updatedComments[0].text).toBe(specialCharsText);
      expect(updatedComments[0].text).toContain('🚀 ✨ 💻'); // Unicode preserved
      expect(updatedComments[0].text).toContain('"quotes"'); // Quotes preserved
      expect(updatedComments[0].text).toContain("'apostrophes'"); // Apostrophes preserved
    });
  });

  describe('Fix verification - no escaped characters', () => {
    it('should not contain escaped newlines (\\n) in updated comment text', async () => {
      const problematicText = 'hello worlds\n\n\nwhat are you doing?';

      const testComment: Comment = {
        id: 'test-no-escaped',
        filePath: 'test.js',
        startLine: 1,
        endLine: 1,
        text: 'Original text',
        codeSnippet: 'new content',
        timestamp: new Date().toISOString(),
        actor: 'user' as const,
        anchor: {
          baseBranch: 'main',
          currentBranch: 'feature',
          lineContent: 'new content',
          contextLines: { before: [], after: ['line 2', 'line 3'] },
          originalLineNumbers: { start: 1, end: 1 },
        },
        status: 'current',
      };

      commentStorage.addComment(testComment);

      const updateMessage = {
        command: 'updateComment',
        data: {
          commentId: 'test-no-escaped',
          text: problematicText,
        },
      };

      await messageHandler.handleMessage(updateMessage);

      const updatedComments = commentStorage.getAllComments();
      expect(updatedComments).toHaveLength(1);

      // The key assertion - should NOT contain escaped characters
      expect(updatedComments[0].text).not.toContain('\\n');
      expect(updatedComments[0].text).not.toContain('\\t');
      expect(updatedComments[0].text).not.toContain('\\r');

      // Should contain actual newlines
      expect(updatedComments[0].text).toContain('\n');
      expect(updatedComments[0].text).toBe('hello worlds\n\n\nwhat are you doing?');

      // Verify the exact structure
      const lines = updatedComments[0].text.split('\n');
      expect(lines).toHaveLength(4);
      expect(lines[0]).toBe('hello worlds');
      expect(lines[1]).toBe(''); // Empty line
      expect(lines[2]).toBe(''); // Empty line
      expect(lines[3]).toBe('what are you doing?');
    });
  });
});
