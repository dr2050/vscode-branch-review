import { SyntaxHighlighter } from '../../ui/SyntaxHighlighter';

/**
 * Backend markdown renderer with syntax highlighting support
 * Renders markdown to HTML using existing PrismJS infrastructure
 */
export class MarkdownRenderer {
  /**
   * Render markdown text to HTML with syntax highlighting for code blocks
   */
  static renderMarkdown(text: string): string {
    if (!text) return '';

    // Store code blocks temporarily to avoid processing them
    const codeBlocks: string[] = [];
    const codeBlockPlaceholder = '___CODE_BLOCK_PLACEHOLDER___';

    // Extract and replace code blocks with placeholders
    let html = text.replace(/```(\w+)?\n([\s\S]*?)\n```/g, (match, language, code) => {
      const lang = language || '';

      let processedCodeBlock: string;
      if (lang && MarkdownRenderer.isLanguageSupported(lang)) {
        // Use existing SyntaxHighlighter with fake file extension
        const fakeFilePath = `temp.${MarkdownRenderer.getExtensionForLanguage(lang)}`;
        const highlightedCode = SyntaxHighlighter.addSyntaxHighlighting(code, fakeFilePath);
        processedCodeBlock = `<pre class="br-code-block"><code class="br-code language-${lang}">${highlightedCode}</code></pre>`;
      } else {
        // No syntax highlighting, but still escape and structure properly
        const escapedCode = MarkdownRenderer.escapeHtml(code);
        processedCodeBlock = `<pre class="br-code-block"><code class="br-code${lang ? ` language-${lang}` : ''}">${escapedCode}</code></pre>`;
      }

      const index = codeBlocks.length;
      codeBlocks.push(processedCodeBlock);
      return `${codeBlockPlaceholder}${index}${codeBlockPlaceholder}`;
    });

    // Now escape HTML in the remaining text (outside code blocks)
    html = MarkdownRenderer.escapeHtml(html);

    // Handle inline code (`code`) - escape content
    html = html.replace(/`([^`]+)`/g, (match, code) => {
      const escapedCode = MarkdownRenderer.escapeHtml(code);
      return `<code class="br-inline-code">${escapedCode}</code>`;
    });

    // Handle basic formatting
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>'); // **bold**
    html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>'); // *italic*

    // Handle line breaks (but not inside code blocks)
    html = html.replace(/\n/g, '<br>');

    // Restore code blocks
    html = html.replace(
      new RegExp(`${codeBlockPlaceholder}(\\d+)${codeBlockPlaceholder}`, 'g'),
      (match, index) => {
        return codeBlocks[parseInt(index)];
      }
    );

    return html;
  }

  /**
   * Check if a language is supported by our syntax highlighter
   */
  private static isLanguageSupported(language: string): boolean {
    const supportedLanguages = [
      'javascript',
      'typescript',
      'jsx',
      'tsx',
      'python',
      'java',
      'csharp',
      'cpp',
      'c',
      'go',
      'rust',
      'php',
      'ruby',
      'swift',
      'kotlin',
      'scala',
      'html',
      'css',
      'scss',
      'json',
      'yaml',
      'markdown',
      'bash',
      'sql',
      'xml',
    ];
    return supportedLanguages.includes(language.toLowerCase());
  }

  /**
   * Get file extension for a given language (for SyntaxHighlighter compatibility)
   */
  private static getExtensionForLanguage(language: string): string {
    const languageToExtension: { [key: string]: string } = {
      javascript: 'js',
      typescript: 'ts',
      jsx: 'jsx',
      tsx: 'tsx',
      python: 'py',
      java: 'java',
      csharp: 'cs',
      cpp: 'cpp',
      c: 'c',
      go: 'go',
      rust: 'rs',
      php: 'php',
      ruby: 'rb',
      swift: 'swift',
      kotlin: 'kt',
      scala: 'scala',
      html: 'html',
      css: 'css',
      scss: 'scss',
      json: 'json',
      yaml: 'yaml',
      markdown: 'md',
      bash: 'sh',
      sql: 'sql',
      xml: 'xml',
    };
    return languageToExtension[language.toLowerCase()] || 'txt';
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
