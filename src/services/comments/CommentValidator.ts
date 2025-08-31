import { Comment } from './CommentStorage';
import { FileDiff } from '../index';
import { ErrorHandler } from '../../shared';

/**
 * Handles comment validation and repositioning logic
 * Separated from CommentStorage for single responsibility
 */
export class CommentValidator {
  /**
   * Advanced comment validation with smart repositioning
   */
  validateAndRepositionComment(
    comment: Comment,
    currentFileDiff: FileDiff
  ): {
    isValid: boolean;
    newPosition?: { startLine: number; endLine: number };
    status: 'current' | 'outdated' | 'moved';
    reason: string;
  } {
    try {
      const currentLines = currentFileDiff.newContent.split('\n');

      // First, try exact position match (most common case)
      if (this.checkExactPosition(comment, currentLines)) {
        return {
          isValid: true,
          status: 'current',
          reason: 'Lines unchanged at original position',
          newPosition: { startLine: comment.startLine, endLine: comment.endLine },
        };
      }

      // Try to find the lines using surrounding context
      const repositionResult = this.findLinesWithContext(comment, currentLines);
      if (repositionResult.found) {
        return {
          isValid: true,
          status: 'moved',
          reason: `Lines moved from ${comment.startLine}-${comment.endLine} to ${repositionResult.startLine}-${repositionResult.endLine}`,
          newPosition: {
            startLine: repositionResult.startLine!,
            endLine: repositionResult.endLine!,
          },
        };
      }

      // Lines not found - mark as outdated but keep accessible
      return {
        isValid: false,
        status: 'outdated',
        reason: 'Lines have been modified or removed',
      };
    } catch (error) {
      ErrorHandler.handleWarning(
        `Error validating comment: ${error instanceof Error ? error.message : String(error)}`,
        ErrorHandler.createContext('CommentValidator', 'validateAndRepositionComment', {
          commentId: comment.id,
        }),
        false
      );
      return { isValid: false, status: 'outdated', reason: `Validation error: ${error}` };
    }
  }

  /**
   * Get detailed validation info for debugging
   */
  getCommentValidationInfo(
    comment: Comment,
    currentFileDiff: FileDiff
  ): {
    valid: boolean;
    reason?: string;
    originalLines?: string;
    currentLines?: string;
  } {
    try {
      const currentLines = currentFileDiff.newContent.split('\n');

      if (comment.startLine < 1 || comment.endLine > currentLines.length) {
        return {
          valid: false,
          reason: `Line numbers out of bounds: ${comment.startLine}-${comment.endLine} vs file length ${currentLines.length}`,
        };
      }

      if (comment.startLine > comment.endLine) {
        return {
          valid: false,
          reason: `Invalid line range: ${comment.startLine}-${comment.endLine}`,
        };
      }

      const commentedLines = currentLines.slice(comment.startLine - 1, comment.endLine).join('\n');
      const currentContent = this.normalizeContent(commentedLines);
      const anchorContent = this.normalizeContent(comment.anchor.lineContent);
      const valid = currentContent === anchorContent;

      return {
        valid,
        reason: valid ? 'Lines match' : 'Line content has changed',
        originalLines: comment.codeSnippet,
        currentLines: commentedLines,
      };
    } catch (error) {
      return { valid: false, reason: `Validation error: ${error}` };
    }
  }

  private checkExactPosition(comment: Comment, currentLines: string[]): boolean {
    if (comment.endLine > currentLines.length) {
      return false;
    }

    const currentContent = currentLines.slice(comment.startLine - 1, comment.endLine).join('\n');
    return (
      this.normalizeContent(currentContent) === this.normalizeContent(comment.anchor.lineContent)
    );
  }

  private findLinesWithContext(
    comment: Comment,
    currentLines: string[]
  ): {
    found: boolean;
    startLine?: number;
    endLine?: number;
  } {
    const anchor = comment.anchor;
    const targetContent = this.normalizeContent(anchor.lineContent);
    const beforeContext = anchor.contextLines.before;
    const afterContext = anchor.contextLines.after;

    // Search for the pattern: before context + target content + after context
    for (let i = 0; i < currentLines.length; i++) {
      // Check if we can match the before context
      if (beforeContext.length > 0) {
        const beforeStart = i - beforeContext.length;
        if (beforeStart < 0) continue;

        const currentBefore = currentLines.slice(beforeStart, i);
        if (!this.arraysMatch(beforeContext, currentBefore)) continue;
      }

      // Check if we can match the target content
      const contentLength = comment.endLine - comment.startLine + 1;
      if (i + contentLength > currentLines.length) break;

      const currentContent = currentLines.slice(i, i + contentLength).join('\n');
      if (this.normalizeContent(currentContent) !== targetContent) continue;

      // Check if we can match the after context
      if (afterContext.length > 0) {
        const afterStart = i + contentLength;
        if (afterStart + afterContext.length > currentLines.length) continue;

        const currentAfter = currentLines.slice(afterStart, afterStart + afterContext.length);
        if (!this.arraysMatch(afterContext, currentAfter)) continue;
      }

      // Found a match!
      return {
        found: true,
        startLine: i + 1, // Convert to 1-based indexing
        endLine: i + contentLength,
      };
    }

    return { found: false };
  }

  private normalizeContent(content: string): string {
    // Normalize whitespace and line endings for comparison
    return content.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  }

  private arraysMatch(arr1: string[], arr2: string[]): boolean {
    if (arr1.length !== arr2.length) return false;
    return arr1.every(
      (line, index) => this.normalizeContent(line) === this.normalizeContent(arr2[index])
    );
  }
}
