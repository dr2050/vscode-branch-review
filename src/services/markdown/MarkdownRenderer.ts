import MarkdownIt from 'markdown-it';
import prism from 'markdown-it-prism';

/**
 * Backend markdown renderer with syntax highlighting support
 * Renders markdown to HTML using markdown-it with existing PrismJS infrastructure
 */
export class MarkdownRenderer {
  private static markdownIt: MarkdownIt;
  /**
   * Initialize markdown-it instance with prism plugin for syntax highlighting
   */
  private static getMarkdownIt(): MarkdownIt {
    if (!MarkdownRenderer.markdownIt) {
      MarkdownRenderer.markdownIt = new MarkdownIt({
        html: false, // Disable HTML for security
        breaks: true, // Convert line breaks to <br>
        linkify: true, // Auto-convert URLs to links
        typographer: false, // Disable smart quotes to maintain compatibility
      });

      // Use markdown-it-prism plugin for syntax highlighting
      MarkdownRenderer.markdownIt.use(prism, {
        highlightInlineCode: false, // We'll handle inline code separately
      });

      // Custom paragraph renderer - avoid wrapping simple content in <p> tags
      MarkdownRenderer.markdownIt.renderer.rules.paragraph_open = () => '';
      MarkdownRenderer.markdownIt.renderer.rules.paragraph_close = (tokens, idx) => {
        // Add paragraph break only if there's another paragraph following
        const nextToken = tokens[idx + 1];
        if (nextToken && nextToken.type === 'paragraph_open') {
          return '<br><br>';
        }
        return '';
      };

      // Custom renderer for inline code to maintain existing CSS classes
      MarkdownRenderer.markdownIt.renderer.rules.code_inline = (tokens, idx) => {
        const token = tokens[idx];
        const content = MarkdownRenderer.escapeHtml(token.content);
        return `<code class="br-inline-code">${content}</code>`;
      };
    }

    return MarkdownRenderer.markdownIt;
  }

  /**
   * Render markdown text to HTML with syntax highlighting for code blocks
   */
  static renderMarkdown(text: string): string {
    if (!text) return '';

    const md = MarkdownRenderer.getMarkdownIt();
    const result = md.render(text);

    // Clean up any trailing newlines and return
    return result.replace(/<br>\n/g, '<br>').trim();
  }

  /**
   * Escape HTML characters to prevent XSS
   */
  private static escapeHtml(text: string): string {
    const map: { [key: string]: string } = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;',
    };
    return text.replace(/[&<>"']/g, m => map[m]);
  }
}
