import { CommentStorage, Comment, MarkdownRenderer, ServiceFactory } from '../src/services';
import { CommentMessageHandler } from '../src/ui/messageHandlers/CommentMessageHandler';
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

// Mock dependencies for CommentMessageHandler
const mockGitBranchManager = {
  getCurrentBranch: jest.fn().mockResolvedValue('feature-branch'),
};

const mockReviewPanel = {
  getCurrentBaseBranch: jest.fn().mockReturnValue('main'),
  postMessage: jest.fn(),
};

const mockFileDiff = {
  filePath: 'test.js',
  status: 'modified' as const,
  oldContent: 'old content',
  newContent: 'line1\nline2\nline3\nline4\nline5',
  hunks: [],
};

describe('Markdown Integration Tests', () => {
  let commentStorage: CommentStorage;
  let commentHandler: CommentMessageHandler;

  beforeEach(() => {
    mockMemento.clear();
    const services = ServiceFactory.createServices(mockContext);
    commentStorage = services.commentStorage;

    commentHandler = new CommentMessageHandler(
      commentStorage,
      mockGitBranchManager as any,
      '/test/workspace',
      mockReviewPanel,
      () => [mockFileDiff]
    );

    // Reset mocks
    jest.clearAllMocks();
  });

  describe('Comment Creation with Markdown Rendering', () => {
    test('should create comment with pre-rendered markdown HTML', async () => {
      const commentText = 'This is a **bold** comment with `inline code`.';

      await commentHandler.handleAddComment({
        filePath: 'test.js',
        startLine: 2,
        endLine: 2,
        text: commentText,
        codeSnippet: 'line2',
      });

      const comments = commentStorage.getAllComments();
      expect(comments).toHaveLength(1);

      const comment = comments[0];
      expect(comment.text).toBe(commentText);
      expect(comment.renderedHtml).toBeDefined();
      expect(comment.renderedHtml).toContain('<strong>bold</strong>');
      expect(comment.renderedHtml).toContain('<code class="br-inline-code">inline code</code>');
    });

    test('should create comment with syntax-highlighted code blocks', async () => {
      const commentText = `Found a bug in this function:

\`\`\`javascript
function calculateTotal(items) {
  return items.reduce((sum, item) => sum + item.price, 0);
}
\`\`\`

The reduce method should handle empty arrays.`;

      await commentHandler.handleAddComment({
        filePath: 'test.js',
        startLine: 3,
        endLine: 5,
        text: commentText,
        codeSnippet: 'line3\nline4\nline5',
      });

      const comments = commentStorage.getAllComments();
      expect(comments).toHaveLength(1);

      const comment = comments[0];
      expect(comment.renderedHtml).toBeDefined();
      expect(comment.renderedHtml).toContain('<pre class="language-javascript">');
      expect(comment.renderedHtml).toContain('<code class="language-javascript">');
      expect(comment.renderedHtml).toContain('class="token function"'); // PrismJS syntax highlighting
      expect(comment.renderedHtml).toContain('class="token keyword"'); // function keyword
    });

    test('should handle multiple programming languages in comments', async () => {
      const commentText = `Here are examples in different languages:

\`\`\`python
def hello():
    print("Hello World")
\`\`\`

\`\`\`typescript
interface User {
  name: string;
  age: number;
}
\`\`\``;

      await commentHandler.handleAddComment({
        filePath: 'test.js',
        startLine: 1,
        endLine: 1,
        text: commentText,
        codeSnippet: 'line1',
      });

      const comments = commentStorage.getAllComments();
      const comment = comments[0];

      expect(comment.renderedHtml).toContain('language-python');
      expect(comment.renderedHtml).toContain('language-typescript');
      expect(comment.renderedHtml).toContain('class="token keyword"'); // def, interface keywords
    });

    test('should escape HTML in comment text for security', async () => {
      const commentText = 'This contains <script>alert("xss")</script> malicious content.';

      await commentHandler.handleAddComment({
        filePath: 'test.js',
        startLine: 1,
        endLine: 1,
        text: commentText,
        codeSnippet: 'line1',
      });

      const comments = commentStorage.getAllComments();
      const comment = comments[0];

      expect(comment.renderedHtml).toContain('&lt;script&gt;');
      expect(comment.renderedHtml).toContain('&lt;/script&gt;');
      expect(comment.renderedHtml).not.toContain('<script>');
    });
  });

  describe('Comment Updates with Markdown Rendering', () => {
    test('should update comment with new pre-rendered markdown', async () => {
      // First create a comment
      await commentHandler.handleAddComment({
        filePath: 'test.js',
        startLine: 1,
        endLine: 1,
        text: 'Original comment',
        codeSnippet: 'line1',
      });

      const comments = commentStorage.getAllComments();
      const commentId = comments[0].id;

      // Update the comment with markdown
      const newText = 'Updated comment with **bold** text and `code`.';
      await commentHandler.handleUpdateComment({
        commentId,
        text: newText,
      });

      const updatedComments = commentStorage.getAllComments();
      const updatedComment = updatedComments[0];

      expect(updatedComment.text).toBe(newText);
      expect(updatedComment.renderedHtml).toBeDefined();
      expect(updatedComment.renderedHtml).toContain('<strong>bold</strong>');
      expect(updatedComment.renderedHtml).toContain('<code class="br-inline-code">code</code>');
    });

    test('should update timestamp when comment is updated', async () => {
      // Create comment
      await commentHandler.handleAddComment({
        filePath: 'test.js',
        startLine: 1,
        endLine: 1,
        text: 'Original comment',
        codeSnippet: 'line1',
      });

      const originalComment = commentStorage.getAllComments()[0];
      const originalTimestamp = originalComment.timestamp;

      // Wait a bit to ensure timestamp difference
      await new Promise(resolve => setTimeout(resolve, 10));

      // Update comment
      await commentHandler.handleUpdateComment({
        commentId: originalComment.id,
        text: 'Updated comment',
      });

      const updatedComment = commentStorage.getAllComments()[0];
      expect(updatedComment.timestamp).not.toBe(originalTimestamp);
      expect(new Date(updatedComment.timestamp).getTime()).toBeGreaterThan(
        new Date(originalTimestamp).getTime()
      );
    });
  });

  describe('Backward Compatibility', () => {
    test('should handle existing comments without renderedHtml field', () => {
      // Simulate an old comment without renderedHtml
      const oldComment: Comment = {
        id: 'old-comment-1',
        filePath: 'test.js',
        startLine: 1,
        endLine: 1,
        text: 'Old comment without rendered HTML',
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
        // Note: no renderedHtml field
      };

      commentStorage.addComment(oldComment);
      const comments = commentStorage.getAllComments();

      expect(comments).toHaveLength(1);
      expect(comments[0].text).toBe('Old comment without rendered HTML');
      expect(comments[0].renderedHtml).toBeUndefined();
    });

    test('should update old comments to include renderedHtml when edited', async () => {
      // Create an old comment without renderedHtml
      const oldComment: Comment = {
        id: 'old-comment-1',
        filePath: 'test.js',
        startLine: 1,
        endLine: 1,
        text: 'Old comment',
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

      commentStorage.addComment(oldComment);

      // Update the comment - should add renderedHtml
      await commentHandler.handleUpdateComment({
        commentId: 'old-comment-1',
        text: 'Updated old comment with **markdown**',
      });

      const updatedComments = commentStorage.getAllComments();
      const updatedComment = updatedComments[0];

      expect(updatedComment.renderedHtml).toBeDefined();
      expect(updatedComment.renderedHtml).toContain('<strong>markdown</strong>');
    });
  });

  describe('Message Posting Integration', () => {
    test('should post COMMENTS_UPDATED message after adding comment', async () => {
      await commentHandler.handleAddComment({
        filePath: 'test.js',
        startLine: 1,
        endLine: 1,
        text: 'Test comment',
        codeSnippet: 'line1',
      });

      expect(mockReviewPanel.postMessage).toHaveBeenCalledWith({
        command: 'commentsUpdated',
        comments: expect.arrayContaining([
          expect.objectContaining({
            text: 'Test comment',
            renderedHtml: expect.any(String),
          }),
        ]),
      });
    });

    test('should post COMMENTS_UPDATED message after updating comment', async () => {
      // Create comment first
      await commentHandler.handleAddComment({
        filePath: 'test.js',
        startLine: 1,
        endLine: 1,
        text: 'Original comment',
        codeSnippet: 'line1',
      });

      const commentId = commentStorage.getAllComments()[0].id;
      jest.clearAllMocks(); // Clear the add comment call

      // Update comment
      await commentHandler.handleUpdateComment({
        commentId,
        text: 'Updated comment',
      });

      expect(mockReviewPanel.postMessage).toHaveBeenCalledWith({
        command: 'commentsUpdated',
        comments: expect.arrayContaining([
          expect.objectContaining({
            text: 'Updated comment',
            renderedHtml: expect.any(String),
          }),
        ]),
      });
    });
  });

  describe('MarkdownRenderer Direct Tests', () => {
    test('should render complex markdown correctly', () => {
      const markdown = `# Header

This is a paragraph with **bold** and *italic* text.

\`\`\`javascript
const greeting = "Hello World";
console.log(greeting);
\`\`\`

And some \`inline code\` here.`;

      const result = MarkdownRenderer.renderMarkdown(markdown);

      expect(result).toContain('<strong>bold</strong>');
      expect(result).toContain('<em>italic</em>');
      expect(result).toContain('<pre class="language-javascript">');
      expect(result).toContain('language-javascript');
      expect(result).toContain('class="token');
      expect(result).toContain('<code class="br-inline-code">inline code</code>');
    });

    test('should handle empty and null inputs gracefully', () => {
      expect(MarkdownRenderer.renderMarkdown('')).toBe('');
      expect(MarkdownRenderer.renderMarkdown(null as any)).toBe('');
      expect(MarkdownRenderer.renderMarkdown(undefined as any)).toBe('');
    });
  });
});
