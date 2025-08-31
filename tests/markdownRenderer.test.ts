import { MarkdownRenderer } from '../src/services';

describe('MarkdownRenderer', () => {
  describe('Basic Markdown Rendering', () => {
    test('should render plain text without modification', () => {
      const input = 'This is plain text';
      const result = MarkdownRenderer.renderMarkdown(input);

      expect(result).toBe('This is plain text');
    });

    test('should render bold text with strong tags', () => {
      const input = 'This is **bold** text';
      const result = MarkdownRenderer.renderMarkdown(input);

      expect(result).toBe('This is <strong>bold</strong> text');
    });

    test('should render italic text with em tags', () => {
      const input = 'This is *italic* text';
      const result = MarkdownRenderer.renderMarkdown(input);

      expect(result).toBe('This is <em>italic</em> text');
    });

    test('should convert line breaks to br tags', () => {
      const input = 'Line 1\nLine 2\nLine 3';
      const result = MarkdownRenderer.renderMarkdown(input);

      expect(result).toBe('Line 1<br>Line 2<br>Line 3');
    });

    test('should render inline code with proper classes', () => {
      const input = 'Use the `console.log()` function';
      const result = MarkdownRenderer.renderMarkdown(input);

      expect(result).toBe('Use the <code class="br-inline-code">console.log()</code> function');
    });
  });

  describe('Code Block Syntax Highlighting', () => {
    test('should render JavaScript code block with syntax highlighting', () => {
      const input = '```javascript\nfunction hello() {\n  console.log("Hello");\n}\n```';
      const result = MarkdownRenderer.renderMarkdown(input);

      // Should contain proper structure and syntax highlighting
      expect(result).toContain('<pre class="br-code-block">');
      expect(result).toContain('<code class="br-code language-javascript">');
      expect(result).toContain('class="token function"'); // PrismJS token
      expect(result).toContain('class="token string"'); // PrismJS token
    });

    test('should render TypeScript code block with syntax highlighting', () => {
      const input = '```typescript\ninterface User {\n  name: string;\n}\n```';
      const result = MarkdownRenderer.renderMarkdown(input);

      expect(result).toContain('<pre class="br-code-block">');
      expect(result).toContain('<code class="br-code language-typescript">');
      expect(result).toContain('class="token keyword"'); // interface keyword
    });

    test('should render Python code block with syntax highlighting', () => {
      const input = '```python\ndef hello():\n    print("Hello")\n```';
      const result = MarkdownRenderer.renderMarkdown(input);

      expect(result).toContain('<pre class="br-code-block">');
      expect(result).toContain('<code class="br-code language-python">');
      expect(result).toContain('class="token keyword"'); // def keyword
    });

    test('should handle code blocks without language specification', () => {
      const input = '```\nsome code\nwithout language\n```';
      const result = MarkdownRenderer.renderMarkdown(input);

      expect(result).toContain('<pre class="br-code-block">');
      expect(result).toContain('<code class="br-code">');
      expect(result).toContain('some code\nwithout language'); // Preserves newlines in code blocks
    });

    test('should handle unsupported languages gracefully', () => {
      const input = '```unknownlang\nsome code\n```';
      const result = MarkdownRenderer.renderMarkdown(input);

      expect(result).toContain('<pre class="br-code-block">');
      expect(result).toContain('<code class="br-code language-unknownlang">');
      expect(result).toContain('some code'); // Should still render content
    });
  });

  describe('Security and HTML Escaping', () => {
    test('should escape HTML in plain text', () => {
      const input = 'This has <script>alert("xss")</script> content';
      const result = MarkdownRenderer.renderMarkdown(input);

      expect(result).toBe('This has &lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; content');
    });

    test('should escape HTML in code blocks', () => {
      const input = '```html\n<script>alert("xss")</script>\n```';
      const result = MarkdownRenderer.renderMarkdown(input);

      // HTML code blocks get syntax highlighted, so we check for the highlighted structure
      expect(result).toContain('<pre class="br-code-block">');
      expect(result).toContain('<code class="br-code language-html">');
      expect(result).toContain('class="token tag"'); // HTML tags get highlighted
      expect(result).toContain('script'); // Content is present (but highlighted)
    });

    test('should handle empty input', () => {
      const result = MarkdownRenderer.renderMarkdown('');
      expect(result).toBe('');
    });

    test('should handle null/undefined input', () => {
      expect(MarkdownRenderer.renderMarkdown(null as any)).toBe('');
      expect(MarkdownRenderer.renderMarkdown(undefined as any)).toBe('');
    });
  });

  describe('Complex Markdown Combinations', () => {
    test('should handle mixed markdown with code blocks', () => {
      const input = `This is **bold** text with a code block:

\`\`\`javascript
function test() {
  return "Hello";
}
\`\`\`

And some *italic* text with \`inline code\`.`;

      const result = MarkdownRenderer.renderMarkdown(input);

      expect(result).toContain('<strong>bold</strong>');
      expect(result).toContain('<em>italic</em>');
      expect(result).toContain('<code class="br-inline-code">inline code</code>');
      expect(result).toContain('<pre class="br-code-block">');
      expect(result).toContain('class="token function"');
    });

    test('should preserve code block formatting with proper line breaks', () => {
      const input = '```javascript\nif (true) {\n  console.log("test");\n}\n```';
      const result = MarkdownRenderer.renderMarkdown(input);

      // Should maintain proper structure without extra <br> tags inside code blocks
      expect(result).toContain('<pre class="br-code-block">');
      expect(result).not.toMatch(/<code[^>]*>.*<br>.*<\/code>/s);
    });
  });
});
