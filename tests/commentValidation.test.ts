import { CommentStorage, Comment, ServiceFactory } from '../src/services';
import { FileDiff } from '../src/services';
import * as vscode from 'vscode';

// Mock VSCode extension context
class MockMemento {
  private data = new Map<string, any>();

  get(key: string): any {
    return this.data.get(key);
  }

  update(key: string, value: any): Thenable<void> {
    this.data.set(key, value);
    return Promise.resolve();
  }

  clear(): void {
    this.data.clear();
  }

  setKeysForSync(keys: readonly string[]): void {
    // Mock implementation
  }
}

const mockMemento = new MockMemento();
const mockContext = {
  globalState: mockMemento,
} as any as vscode.ExtensionContext;

describe('Comment Validation and Repositioning', () => {
  let commentStorage: CommentStorage;

  beforeEach(() => {
    const services = ServiceFactory.createServices(mockContext);
    commentStorage = services.commentStorage;
    // Clear storage before each test
    mockMemento.clear();
  });

  describe('Comment Anchor Creation', () => {
    test('should create proper anchor with context lines', () => {
      const fileDiff: FileDiff = {
        filePath: 'test.js',
        status: 'modified',
        oldContent: 'old content',
        newContent: 'line1\nline2\nline3\nline4\nline5\nline6\nline7\nline8',
        hunks: [],
      };

      const anchor = commentStorage.createCommentAnchor(
        'main',
        'feature',
        fileDiff,
        4, // startLine
        5 // endLine
      );

      expect(anchor.baseBranch).toBe('main');
      expect(anchor.currentBranch).toBe('feature');
      expect(anchor.lineContent).toBe('line4\nline5');
      expect(anchor.contextLines.before).toEqual(['line1', 'line2', 'line3']);
      expect(anchor.contextLines.after).toEqual(['line6', 'line7', 'line8']);
      expect(anchor.originalLineNumbers.start).toBe(4);
      expect(anchor.originalLineNumbers.end).toBe(5);
    });

    test('should handle edge cases for context lines', () => {
      const fileDiff: FileDiff = {
        filePath: 'test.js',
        status: 'modified',
        oldContent: '',
        newContent: 'line1\nline2\nline3',
        hunks: [],
      };

      // Comment at the beginning
      const anchorStart = commentStorage.createCommentAnchor('main', 'feature', fileDiff, 1, 1);
      expect(anchorStart.contextLines.before).toEqual([]);
      expect(anchorStart.contextLines.after).toEqual(['line2', 'line3']);

      // Comment at the end
      const anchorEnd = commentStorage.createCommentAnchor('main', 'feature', fileDiff, 3, 3);
      expect(anchorEnd.contextLines.before).toEqual(['line1', 'line2']);
      expect(anchorEnd.contextLines.after).toEqual([]);
    });
  });

  describe('Exact Position Validation', () => {
    test('should validate comment at exact same position', () => {
      const comment: Comment = {
        id: 'test-1',
        filePath: 'test.js',
        startLine: 2,
        endLine: 3,
        text: 'Test comment',
        codeSnippet: 'line2\nline3',
        timestamp: new Date().toISOString(),
        actor: 'user' as const,
        anchor: {
          baseBranch: 'main',
          currentBranch: 'feature',
          lineContent: 'line2\nline3',
          contextLines: { before: ['line1'], after: ['line4'] },
          originalLineNumbers: { start: 2, end: 3 },
        },
        status: 'current',
      };

      const fileDiff: FileDiff = {
        filePath: 'test.js',
        status: 'modified',
        oldContent: '',
        newContent: 'line1\nline2\nline3\nline4',
        hunks: [],
      };

      const result = commentStorage.validateAndRepositionComment(comment, fileDiff);

      expect(result.isValid).toBe(true);
      expect(result.status).toBe('current');
      expect(result.reason).toBe('Lines unchanged at original position');
      expect(result.newPosition).toEqual({ startLine: 2, endLine: 3 });
    });

    test('should reject comment when content changed at same position', () => {
      const comment: Comment = {
        id: 'test-1',
        filePath: 'test.js',
        startLine: 2,
        endLine: 2,
        text: 'Test comment',
        codeSnippet: 'original line2',
        timestamp: new Date().toISOString(),
        actor: 'user' as const,
        anchor: {
          baseBranch: 'main',
          currentBranch: 'feature',
          lineContent: 'original line2',
          contextLines: { before: ['line1'], after: ['line3'] },
          originalLineNumbers: { start: 2, end: 2 },
        },
        status: 'current',
      };

      const fileDiff: FileDiff = {
        filePath: 'test.js',
        status: 'modified',
        oldContent: '',
        newContent: 'line1\nmodified line2\nline3',
        hunks: [],
      };

      const result = commentStorage.validateAndRepositionComment(comment, fileDiff);

      // Should try to reposition using context
      expect(result.isValid).toBe(false);
      expect(result.status).toBe('outdated');
    });
  });

  describe('Context-Based Repositioning', () => {
    test('should reposition comment when lines moved down', () => {
      const comment: Comment = {
        id: 'test-1',
        filePath: 'test.js',
        startLine: 2,
        endLine: 3,
        text: 'Test comment',
        codeSnippet: 'target line1\ntarget line2',
        timestamp: new Date().toISOString(),
        actor: 'user' as const,
        anchor: {
          baseBranch: 'main',
          currentBranch: 'feature',
          lineContent: 'target line1\ntarget line2',
          contextLines: {
            before: ['context before'],
            after: ['context after'],
          },
          originalLineNumbers: { start: 2, end: 3 },
        },
        status: 'current',
      };

      const fileDiff: FileDiff = {
        filePath: 'test.js',
        status: 'modified',
        oldContent: '',
        newContent: 'new line\ncontext before\ntarget line1\ntarget line2\ncontext after',
        hunks: [],
      };

      const result = commentStorage.validateAndRepositionComment(comment, fileDiff);

      expect(result.isValid).toBe(true);
      expect(result.status).toBe('moved');
      expect(result.newPosition).toEqual({ startLine: 3, endLine: 4 });
      expect(result.reason).toContain('Lines moved from 2-3 to 3-4');
    });

    test('should reposition comment when lines moved up', () => {
      const comment: Comment = {
        id: 'test-1',
        filePath: 'test.js',
        startLine: 4,
        endLine: 4,
        text: 'Test comment',
        codeSnippet: 'target line',
        timestamp: new Date().toISOString(),
        actor: 'user' as const,
        anchor: {
          baseBranch: 'main',
          currentBranch: 'feature',
          lineContent: 'target line',
          contextLines: {
            before: ['context1', 'context2'],
            after: ['after context'],
          },
          originalLineNumbers: { start: 4, end: 4 },
        },
        status: 'current',
      };

      const fileDiff: FileDiff = {
        filePath: 'test.js',
        status: 'modified',
        oldContent: '',
        newContent: 'context1\ncontext2\ntarget line\nafter context',
        hunks: [],
      };

      const result = commentStorage.validateAndRepositionComment(comment, fileDiff);

      expect(result.isValid).toBe(true);
      expect(result.status).toBe('moved');
      expect(result.newPosition).toEqual({ startLine: 3, endLine: 3 });
    });

    test('should handle missing context gracefully', () => {
      const comment: Comment = {
        id: 'test-1',
        filePath: 'test.js',
        startLine: 3,
        endLine: 3,
        text: 'Test comment',
        codeSnippet: 'target line',
        timestamp: new Date().toISOString(),
        actor: 'user' as const,
        anchor: {
          baseBranch: 'main',
          currentBranch: 'feature',
          lineContent: 'target line',
          contextLines: {
            before: ['before1', 'before2'],
            after: ['after1', 'after2'],
          },
          originalLineNumbers: { start: 3, end: 3 },
        },
        status: 'current',
      };

      // Context is missing, should fail to reposition
      const fileDiff: FileDiff = {
        filePath: 'test.js',
        status: 'modified',
        oldContent: '',
        newContent: 'different line\ntarget line\ndifferent after',
        hunks: [],
      };

      const result = commentStorage.validateAndRepositionComment(comment, fileDiff);

      expect(result.isValid).toBe(false);
      expect(result.status).toBe('outdated');
      expect(result.reason).toBe('Lines have been modified or removed');
    });
  });

  describe('Multi-line Comment Validation', () => {
    test('should validate multi-line comments correctly', () => {
      const comment: Comment = {
        id: 'test-1',
        filePath: 'test.js',
        startLine: 2,
        endLine: 4,
        text: 'Multi-line comment',
        codeSnippet: 'line2\nline3\nline4',
        timestamp: new Date().toISOString(),
        actor: 'user' as const,
        anchor: {
          baseBranch: 'main',
          currentBranch: 'feature',
          lineContent: 'line2\nline3\nline4',
          contextLines: {
            before: ['line1'],
            after: ['line5'],
          },
          originalLineNumbers: { start: 2, end: 4 },
        },
        status: 'current',
      };

      const fileDiff: FileDiff = {
        filePath: 'test.js',
        status: 'modified',
        oldContent: '',
        newContent: 'line1\nline2\nline3\nline4\nline5',
        hunks: [],
      };

      const result = commentStorage.validateAndRepositionComment(comment, fileDiff);

      expect(result.isValid).toBe(true);
      expect(result.status).toBe('current');
    });

    test('should reposition multi-line comments when moved', () => {
      const comment: Comment = {
        id: 'test-1',
        filePath: 'test.js',
        startLine: 2,
        endLine: 4,
        text: 'Multi-line comment',
        codeSnippet: 'target1\ntarget2\ntarget3',
        timestamp: new Date().toISOString(),
        actor: 'user' as const,
        anchor: {
          baseBranch: 'main',
          currentBranch: 'feature',
          lineContent: 'target1\ntarget2\ntarget3',
          contextLines: {
            before: ['before'],
            after: ['after'],
          },
          originalLineNumbers: { start: 2, end: 4 },
        },
        status: 'current',
      };

      const fileDiff: FileDiff = {
        filePath: 'test.js',
        status: 'modified',
        oldContent: '',
        newContent: 'inserted1\ninserted2\nbefore\ntarget1\ntarget2\ntarget3\nafter',
        hunks: [],
      };

      const result = commentStorage.validateAndRepositionComment(comment, fileDiff);

      expect(result.isValid).toBe(true);
      expect(result.status).toBe('moved');
      expect(result.newPosition).toEqual({ startLine: 4, endLine: 6 });
    });
  });

  describe('Edge Cases and Error Handling', () => {
    test('should filter out comments without anchor structure', () => {
      // Create a comment without anchor (simulating corrupted data)
      const commentWithoutAnchor = {
        id: 'no-anchor-1',
        filePath: 'test.js',
        startLine: 2,
        endLine: 2,
        text: 'Comment without anchor',
        codeSnippet: 'some line',
        timestamp: new Date().toISOString(),
        actor: 'user' as const,
        // No anchor property - this should be filtered out
        status: 'current',
      };

      // Create a valid comment with anchor
      const validComment: Comment = {
        id: 'valid-1',
        filePath: 'test.js',
        startLine: 1,
        endLine: 1,
        text: 'Valid comment',
        codeSnippet: 'line1',
        timestamp: new Date().toISOString(),
        actor: 'user' as const,
        anchor: {
          baseBranch: 'main',
          currentBranch: 'feature',
          lineContent: 'line1',
          contextLines: { before: [], after: ['line2'] },
          originalLineNumbers: { start: 1, end: 1 },
        },
        status: 'current',
      };

      // Save both comments to storage
      const mockContext = {
        globalState: {
          get: jest.fn().mockReturnValue([commentWithoutAnchor, validComment]),
          update: jest.fn(),
        },
      } as any;

      const services = ServiceFactory.createServices(mockContext);
      const testCommentStorage = services.commentStorage;

      // getAllComments should filter out the comment without anchor
      const allComments = testCommentStorage.getAllComments();

      expect(allComments).toHaveLength(1);
      expect(allComments[0].id).toBe('valid-1');
      expect(allComments[0].anchor).toBeDefined();
    });

    test('should handle comments with out-of-bounds line numbers', () => {
      const comment: Comment = {
        id: 'test-1',
        filePath: 'test.js',
        startLine: 10,
        endLine: 12,
        text: 'Out of bounds comment',
        codeSnippet: 'line10\nline11\nline12',
        timestamp: new Date().toISOString(),
        actor: 'user' as const,
        anchor: {
          baseBranch: 'main',
          currentBranch: 'feature',
          lineContent: 'line10\nline11\nline12',
          contextLines: { before: [], after: [] },
          originalLineNumbers: { start: 10, end: 12 },
        },
        status: 'current',
      };

      const fileDiff: FileDiff = {
        filePath: 'test.js',
        status: 'modified',
        oldContent: '',
        newContent: 'line1\nline2\nline3', // Only 3 lines
        hunks: [],
      };

      const result = commentStorage.validateAndRepositionComment(comment, fileDiff);

      expect(result.isValid).toBe(false);
      expect(result.status).toBe('outdated');
    });

    test('should handle whitespace and line ending differences', () => {
      const comment: Comment = {
        id: 'test-1',
        filePath: 'test.js',
        startLine: 2,
        endLine: 2,
        text: 'Whitespace test',
        codeSnippet: '  function test() {  ',
        timestamp: new Date().toISOString(),
        actor: 'user' as const,
        anchor: {
          baseBranch: 'main',
          currentBranch: 'feature',
          lineContent: '  function test() {  ',
          contextLines: { before: ['line1'], after: ['line3'] },
          originalLineNumbers: { start: 2, end: 2 },
        },
        status: 'current',
      };

      const fileDiff: FileDiff = {
        filePath: 'test.js',
        status: 'modified',
        oldContent: '',
        newContent: 'line1\r\n  function test() {\t\r\nline3', // Different whitespace and line endings
        hunks: [],
      };

      const result = commentStorage.validateAndRepositionComment(comment, fileDiff);

      expect(result.isValid).toBe(true);
      expect(result.status).toBe('current');
    });

    test('should handle empty files', () => {
      const comment: Comment = {
        id: 'test-1',
        filePath: 'test.js',
        startLine: 1,
        endLine: 1,
        text: 'Comment on deleted file',
        codeSnippet: 'deleted line',
        timestamp: new Date().toISOString(),
        actor: 'user' as const,
        anchor: {
          baseBranch: 'main',
          currentBranch: 'feature',
          lineContent: 'deleted line',
          contextLines: { before: [], after: [] },
          originalLineNumbers: { start: 1, end: 1 },
        },
        status: 'current',
      };

      const fileDiff: FileDiff = {
        filePath: 'test.js',
        status: 'deleted',
        oldContent: 'deleted line',
        newContent: '', // Empty file
        hunks: [],
      };

      const result = commentStorage.validateAndRepositionComment(comment, fileDiff);

      expect(result.isValid).toBe(false);
      expect(result.status).toBe('outdated');
    });
  });

  describe('Comment Filtering and Status', () => {
    test('should get valid comments for diff', () => {
      // Create test comments
      const validComment: Comment = {
        id: 'valid-1',
        filePath: 'test.js',
        startLine: 2,
        endLine: 2,
        text: 'Valid comment',
        codeSnippet: 'line2',
        timestamp: new Date().toISOString(),
        actor: 'user' as const,
        anchor: {
          baseBranch: 'main',
          currentBranch: 'feature',
          lineContent: 'line2',
          contextLines: { before: ['line1'], after: ['line3'] },
          originalLineNumbers: { start: 2, end: 2 },
        },
        status: 'current',
      };

      const invalidComment: Comment = {
        id: 'invalid-1',
        filePath: 'test.js',
        startLine: 5,
        endLine: 5,
        text: 'Invalid comment',
        codeSnippet: 'deleted line',
        timestamp: new Date().toISOString(),
        actor: 'user' as const,
        anchor: {
          baseBranch: 'main',
          currentBranch: 'feature',
          lineContent: 'deleted line',
          contextLines: { before: [], after: [] },
          originalLineNumbers: { start: 5, end: 5 },
        },
        status: 'current',
      };

      commentStorage.addComment(validComment);
      commentStorage.addComment(invalidComment);

      const fileDiffs: FileDiff[] = [
        {
          filePath: 'test.js',
          status: 'modified',
          oldContent: '',
          newContent: 'line1\nline2\nline3',
          hunks: [],
        },
      ];

      const validComments = commentStorage.getValidCommentsForDiff(fileDiffs);

      expect(validComments).toHaveLength(1);
      expect(validComments[0].id).toBe('valid-1');
    });

    test('should get all comments with status including invalid ones', () => {
      const comment: Comment = {
        id: 'test-1',
        filePath: 'test.js',
        startLine: 5,
        endLine: 5,
        text: 'Outdated comment',
        codeSnippet: 'old line',
        timestamp: new Date().toISOString(),
        actor: 'user' as const,
        anchor: {
          baseBranch: 'main',
          currentBranch: 'feature',
          lineContent: 'old line',
          contextLines: { before: [], after: [] },
          originalLineNumbers: { start: 5, end: 5 },
        },
        status: 'current',
      };

      commentStorage.addComment(comment);

      const fileDiffs: FileDiff[] = [
        {
          filePath: 'test.js',
          status: 'modified',
          oldContent: '',
          newContent: 'line1\nline2\nline3', // Comment line doesn't exist
          hunks: [],
        },
      ];

      const allComments = commentStorage.getAllCommentsWithStatus(fileDiffs);

      expect(allComments).toHaveLength(1);
      expect(allComments[0].validationInfo.isValid).toBe(false);
      expect(allComments[0].validationInfo.status).toBe('outdated');
    });
  });

  describe('Complex Repositioning Scenarios', () => {
    test('should handle code block reorganization', () => {
      const comment: Comment = {
        id: 'test-1',
        filePath: 'test.js',
        startLine: 3,
        endLine: 5,
        text: 'Function comment',
        codeSnippet: 'function test() {\n  return true;\n}',
        timestamp: new Date().toISOString(),
        actor: 'user' as const,
        anchor: {
          baseBranch: 'main',
          currentBranch: 'feature',
          lineContent: 'function test() {\n  return true;\n}',
          contextLines: {
            before: ['// Before function', ''],
            after: ['', '// After function'],
          },
          originalLineNumbers: { start: 3, end: 5 },
        },
        status: 'current',
      };

      // Code was moved and additional imports added at top
      const fileDiff: FileDiff = {
        filePath: 'test.js',
        status: 'modified',
        oldContent: '',
        newContent:
          'import fs from "fs";\nimport path from "path";\n\n// Before function\n\nfunction test() {\n  return true;\n}\n\n// After function',
        hunks: [],
      };

      const result = commentStorage.validateAndRepositionComment(comment, fileDiff);

      expect(result.isValid).toBe(true);
      expect(result.status).toBe('moved');
      expect(result.newPosition).toEqual({ startLine: 6, endLine: 8 });
    });

    test('should handle multiple similar code blocks', () => {
      const comment: Comment = {
        id: 'test-1',
        filePath: 'test.js',
        startLine: 5,
        endLine: 5,
        text: 'Second function comment',
        codeSnippet: 'function helper() {}',
        timestamp: new Date().toISOString(),
        actor: 'user' as const,
        anchor: {
          baseBranch: 'main',
          currentBranch: 'feature',
          lineContent: 'function helper() {}',
          contextLines: {
            before: ['function main() {}', '', '// Helper functions'],
            after: ['', 'function another() {}'],
          },
          originalLineNumbers: { start: 5, end: 5 },
        },
        status: 'current',
      };

      const fileDiff: FileDiff = {
        filePath: 'test.js',
        status: 'modified',
        oldContent: '',
        newContent:
          'function main() {}\n\n// Helper functions\nfunction helper() {}\n\nfunction another() {}',
        hunks: [],
      };

      const result = commentStorage.validateAndRepositionComment(comment, fileDiff);

      expect(result.isValid).toBe(true);
      expect(result.status).toBe('moved');
      expect(result.newPosition).toEqual({ startLine: 4, endLine: 4 });
    });
  });

  describe('Performance and Memory', () => {
    test('should handle large numbers of comments efficiently', () => {
      const startTime = Date.now();

      // Create 100 comments
      for (let i = 1; i <= 100; i++) {
        const comment: Comment = {
          id: `comment-${i}`,
          filePath: 'large-file.js',
          startLine: i,
          endLine: i,
          text: `Comment ${i}`,
          codeSnippet: `line ${i}`,
          timestamp: new Date().toISOString(),
          actor: 'user' as const,
          anchor: {
            baseBranch: 'main',
            currentBranch: 'feature',
            lineContent: `line ${i}`,
            contextLines: {
              before: i > 1 ? [`line ${i - 1}`] : [],
              after: i < 100 ? [`line ${i + 1}`] : [],
            },
            originalLineNumbers: { start: i, end: i },
          },
          status: 'current',
        };
        commentStorage.addComment(comment);
      }

      // Create large file diff
      const lines = Array.from({ length: 100 }, (_, i) => `line ${i + 1}`);
      const fileDiff: FileDiff = {
        filePath: 'large-file.js',
        status: 'modified',
        oldContent: '',
        newContent: lines.join('\n'),
        hunks: [],
      };

      const validComments = commentStorage.getValidCommentsForDiff([fileDiff]);

      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(validComments).toHaveLength(100);
      expect(duration).toBeLessThan(1000); // Should complete within 1 second
    });
  });
});
