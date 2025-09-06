import { MarkdownRenderer } from '../src/services/markdown/MarkdownRenderer';

/**
 * Test to verify MCP comment markdown rendering fix
 * This test ensures that MCP comments properly render markdown to HTML
 */
describe('MCP Comment Markdown Rendering Fix', () => {
  test('should render markdown in MCP comments correctly', () => {
    const markdownText =
      '**Bold text** and `inline code` with\n\n```javascript\nconst test = "syntax highlighting";\n```';

    const renderedHtml = MarkdownRenderer.renderMarkdown(markdownText);

    // Should contain bold text
    expect(renderedHtml).toContain('<strong>Bold text</strong>');

    // Should contain inline code with proper class
    expect(renderedHtml).toContain('<code class="br-inline-code">inline code</code>');

    // Should contain syntax-highlighted code block
    expect(renderedHtml).toContain('<pre class="language-javascript">');
    expect(renderedHtml).toContain('syntax highlighting');

    // Should not be just plain text (which was the bug)
    expect(renderedHtml).not.toBe(markdownText);
  });

  test('should handle plain text without markdown', () => {
    const plainText = 'This is just plain text';
    const renderedHtml = MarkdownRenderer.renderMarkdown(plainText);

    // Plain text should pass through unchanged
    expect(renderedHtml).toBe(plainText);
  });

  test('should handle empty or null input gracefully', () => {
    expect(MarkdownRenderer.renderMarkdown('')).toBe('');
    expect(MarkdownRenderer.renderMarkdown(null as any)).toBe('');
    expect(MarkdownRenderer.renderMarkdown(undefined as any)).toBe('');
  });

  test('should simulate MCP comment creation with markdown rendering', () => {
    // Simulate what the MCP handlers now do
    const commentText =
      '> **Warning:** This function has a potential issue\n\n```typescript\nfunction buggyCode() {\n  return null;\n}\n```';

    // This is what the MCP handlers now do (after the fix)
    const comment = {
      id: 'test-comment',
      text: commentText,
      renderedHtml: MarkdownRenderer.renderMarkdown(commentText), // Fixed: was just commentText before
      actor: 'ai' as const,
    };

    // Verify the fix
    expect(comment.renderedHtml).toContain('<blockquote>');
    expect(comment.renderedHtml).toContain('<strong>Warning:</strong>');
    expect(comment.renderedHtml).toContain('<pre class="language-typescript">');
    expect(comment.renderedHtml).toContain('buggyCode');

    // Verify it's not just plain text (which was the bug)
    expect(comment.renderedHtml).not.toBe(commentText);
  });

  test('should handle newlines correctly in MCP comments', () => {
    const commentWithNewlines =
      'First line\n\nSecond line after blank line\nThird line immediately after';

    const renderedHtml = MarkdownRenderer.renderMarkdown(commentWithNewlines);

    // Should contain proper line breaks, not escaped \n
    expect(renderedHtml).not.toContain('\\n');
    expect(renderedHtml).toContain('<br>');

    // Should properly handle paragraph breaks
    expect(renderedHtml).toContain('First line<br><br>Second line');
    expect(renderedHtml).toContain('Second line after blank line<br>Third line');
  });
});
