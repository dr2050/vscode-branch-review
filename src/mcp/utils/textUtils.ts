/**
 * Utility functions for text processing in MCP handlers
 */

/**
 * Convert escaped newlines and other escape sequences to actual characters
 * This handles cases where AI sends text with literal \n instead of actual newlines
 */
export function unescapeText(text: string): string {
  return text
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\\\\/g, '\\');
}
