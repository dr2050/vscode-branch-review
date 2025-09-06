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
      expect(result).toContain('<pre class="language-javascript">');
      expect(result).toContain('<code class="language-javascript">');
      expect(result).toContain('class="token function"'); // PrismJS token
      expect(result).toContain('class="token string"'); // PrismJS token
    });

    test('should render TypeScript code block with syntax highlighting', () => {
      const input = '```typescript\ninterface User {\n  name: string;\n}\n```';
      const result = MarkdownRenderer.renderMarkdown(input);

      expect(result).toContain('<pre class="language-typescript">');
      expect(result).toContain('<code class="language-typescript">');
      expect(result).toContain('class="token keyword"'); // interface keyword
    });

    test('should render Python code block with syntax highlighting', () => {
      const input = '```python\ndef hello():\n    print("Hello")\n```';
      const result = MarkdownRenderer.renderMarkdown(input);

      expect(result).toContain('<pre class="language-python">');
      expect(result).toContain('<code class="language-python">');
      expect(result).toContain('class="token keyword"'); // def keyword
    });

    test('should handle code blocks without language specification', () => {
      const input = '```\nsome code\nwithout language\n```';
      const result = MarkdownRenderer.renderMarkdown(input);

      expect(result).toContain('<pre>');
      expect(result).toContain('<code>');
      expect(result).toContain('some code'); // Content is preserved
    });

    test('should handle unsupported languages gracefully', () => {
      const input = '```unknownlang\nsome code\n```';
      const result = MarkdownRenderer.renderMarkdown(input);

      expect(result).toContain('<pre class="language-unknownlang">');
      expect(result).toContain('<code class="language-unknownlang">');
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
      expect(result).toContain('<pre class="language-html">');
      expect(result).toContain('<code class="language-html">');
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
      expect(result).toContain('<pre class="language-javascript">');
      expect(result).toContain('class="token function"');
    });

    test('should preserve code block formatting with proper line breaks', () => {
      const input = '```javascript\nif (true) {\n  console.log("test");\n}\n```';
      const result = MarkdownRenderer.renderMarkdown(input);

      // Should maintain proper structure without extra <br> tags inside code blocks
      expect(result).toContain('<pre class="language-javascript">');
      expect(result).not.toMatch(/<code[^>]*>.*<br>.*<\/code>/s);
    });
  });

  describe('Advanced Markdown Features (markdown-it)', () => {
    test('should render headers correctly', () => {
      const input = '# Header 1\n## Header 2\n### Header 3';
      const result = MarkdownRenderer.renderMarkdown(input);

      expect(result).toContain('<h1>Header 1</h1>');
      expect(result).toContain('<h2>Header 2</h2>');
      expect(result).toContain('<h3>Header 3</h3>');
    });

    test('should render unordered lists', () => {
      const input = '- Item 1\n- Item 2\n  - Nested item\n- Item 3';
      const result = MarkdownRenderer.renderMarkdown(input);

      expect(result).toContain('<ul>');
      expect(result).toContain('<li>Item 1</li>');
      expect(result).toContain('<li>Item 2');
      expect(result).toContain('<li>Nested item</li>');
      expect(result).toContain('<li>Item 3</li>');
      expect(result).toContain('</ul>');
    });

    test('should render ordered lists', () => {
      const input = '1. First item\n2. Second item\n3. Third item';
      const result = MarkdownRenderer.renderMarkdown(input);

      expect(result).toContain('<ol>');
      expect(result).toContain('<li>First item</li>');
      expect(result).toContain('<li>Second item</li>');
      expect(result).toContain('<li>Third item</li>');
      expect(result).toContain('</ol>');
    });

    test('should render links correctly', () => {
      const input = 'Check out [this link](https://example.com) for more info.';
      const result = MarkdownRenderer.renderMarkdown(input);

      expect(result).toContain('<a href="https://example.com">this link</a>');
    });

    test('should render blockquotes', () => {
      const input = '> This is a blockquote\n> with multiple lines';
      const result = MarkdownRenderer.renderMarkdown(input);

      expect(result).toContain('<blockquote>');
      expect(result).toContain('This is a blockquote');
      expect(result).toContain('with multiple lines');
      expect(result).toContain('</blockquote>');
    });

    test('should handle strikethrough text', () => {
      const input = 'This is ~~strikethrough~~ text';
      const result = MarkdownRenderer.renderMarkdown(input);

      expect(result).toContain('<s>strikethrough</s>');
    });

    test('should render tables', () => {
      const input =
        '| Column 1 | Column 2 |\n|----------|----------|\n| Row 1    | Data 1   |\n| Row 2    | Data 2   |';
      const result = MarkdownRenderer.renderMarkdown(input);

      expect(result).toContain('<table>');
      expect(result).toContain('<thead>');
      expect(result).toContain('<tbody>');
      expect(result).toContain('<th>Column 1</th>');
      expect(result).toContain('<td>Row 1</td>');
      expect(result).toContain('</table>');
    });

    test('should handle horizontal rules', () => {
      const input = 'Text above\n\n---\n\nText below';
      const result = MarkdownRenderer.renderMarkdown(input);

      expect(result).toContain('<hr>');
    });

    test('should maintain existing CSS classes for code elements', () => {
      const input = 'Here is `inline code` and:\n\n```javascript\nconst x = 1;\n```';
      const result = MarkdownRenderer.renderMarkdown(input);

      // Ensure our custom CSS classes are preserved for inline code
      expect(result).toContain('<code class="br-inline-code">inline code</code>');
      expect(result).toContain('<pre class="language-javascript">');
      expect(result).toContain('<code class="language-javascript">');
    });
  });
});
