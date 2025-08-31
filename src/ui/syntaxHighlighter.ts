import * as path from 'path';
import * as Prism from 'prismjs';

// Load only essential languages at startup to reduce memory usage
// VSCode extensions need to be careful with dynamic imports and file loading
const loadLanguages = require('prismjs/components/');

// Load only the most commonly used languages to reduce memory footprint
// This reduces memory from ~50MB (298 languages) to ~5MB (essential languages)
const ESSENTIAL_LANGUAGES = [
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

// Load essential languages at startup
try {
  loadLanguages(ESSENTIAL_LANGUAGES);
} catch (error) {
  console.warn('Failed to load some syntax highlighting languages:', error);
}

export class SyntaxHighlighter {
  // Add server-side syntax highlighting using PrismJS
  static addSyntaxHighlighting(content: string, filePath: string): string {
    // Get language from file extension
    const extension = path.extname(filePath).toLowerCase();
    let language = SyntaxHighlighter.getLanguageFromExtension(extension);

    try {
      // If we have a supported language that's already loaded, apply highlighting
      if (language && Prism.languages[language]) {
        const highlighted = Prism.highlight(content, Prism.languages[language], language);
        return highlighted;
      }

      // Fallback to escaped content without highlighting for unsupported languages
      return SyntaxHighlighter.escapeHtml(content);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.warn(`Syntax highlighting failed for ${filePath}:`, errorMessage);
      return SyntaxHighlighter.escapeHtml(content);
    }
  }

  private static getLanguageFromExtension(extension: string): string | null {
    const LANGUAGE_MAP: { [key: string]: string } = {
      '.js': 'javascript',
      '.jsx': 'jsx',
      '.ts': 'typescript',
      '.tsx': 'tsx',
      '.py': 'python',
      '.rb': 'ruby',
      '.php': 'php',
      '.java': 'java',
      '.c': 'c',
      '.cpp': 'cpp',
      '.cc': 'cpp',
      '.cxx': 'cpp',
      '.h': 'c',
      '.hpp': 'cpp',
      '.cs': 'csharp',
      '.go': 'go',
      '.rs': 'rust',
      '.swift': 'swift',
      '.kt': 'kotlin',
      '.scala': 'scala',
      '.sh': 'bash',
      '.bash': 'bash',
      '.zsh': 'bash',
      '.fish': 'bash',
      '.ps1': 'powershell',
      '.html': 'html',
      '.htm': 'html',
      '.xml': 'xml',
      '.css': 'css',
      '.scss': 'scss',
      '.sass': 'sass',
      '.less': 'less',
      '.json': 'json',
      '.yaml': 'yaml',
      '.yml': 'yaml',
      '.toml': 'toml',
      '.ini': 'ini',
      '.cfg': 'ini',
      '.conf': 'ini',
      '.sql': 'sql',
      '.md': 'markdown',
      '.markdown': 'markdown',
      '.tex': 'latex',
      '.r': 'r',
      '.R': 'r',
      '.m': 'matlab',
      '.pl': 'perl',
      '.lua': 'lua',
      '.vim': 'vim',
      '.dockerfile': 'docker',
      '.Dockerfile': 'docker',
      '.makefile': 'makefile',
      '.Makefile': 'makefile',
      '.vue': 'javascript', // Vue files contain JavaScript
    };
    return LANGUAGE_MAP[extension] || null;
  }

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
