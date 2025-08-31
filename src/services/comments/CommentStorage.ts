import * as vscode from 'vscode';
import { STORAGE_KEYS } from '../constants';
import { FileDiff } from '../index';
import { CommentValidator } from './CommentValidator';

export interface Comment {
  id: string;
  filePath: string;
  startLine: number;
  endLine: number;
  text: string;
  renderedHtml?: string; // Pre-rendered markdown HTML (optional for backward compatibility)
  codeSnippet: string;
  timestamp: string;
  actor: 'user' | 'ai'; // Who created the comment
  // Industry-standard approach
  anchor: {
    baseBranch: string; // For display purposes
    currentBranch: string; // For display purposes
    lineContent: string; // Exact content of the commented lines
    contextLines: {
      before: string[]; // Lines before the comment (for repositioning)
      after: string[]; // Lines after the comment (for repositioning)
    };
    originalLineNumbers: {
      start: number;
      end: number;
    };
  };
  status: 'current' | 'outdated' | 'moved'; // Comment status tracking
}

export class CommentStorage {
  private static readonly STORAGE_KEY = STORAGE_KEYS.COMMENTS;
  private context: vscode.ExtensionContext;
  private validator: CommentValidator;

  constructor(context: vscode.ExtensionContext) {
    this.context = context;
    this.validator = new CommentValidator();
  }

  // Generate anchor data for a comment with context
  createCommentAnchor(
    baseBranch: string,
    currentBranch: string,
    fileDiff: FileDiff,
    startLine: number,
    endLine: number
  ): Comment['anchor'] {
    const fileLines = fileDiff.newContent.split('\n');

    // Extract the commented lines
    const commentedLines = fileLines.slice(startLine - 1, endLine);
    const lineContent = commentedLines.join('\n');

    // Capture context lines for repositioning (using 3 lines of context)
    const contextSize = 3;
    const beforeStart = Math.max(0, startLine - 1 - contextSize);
    const afterEnd = Math.min(fileLines.length, endLine + contextSize);

    const before = fileLines.slice(beforeStart, startLine - 1);
    const after = fileLines.slice(endLine, afterEnd);

    return {
      baseBranch,
      currentBranch,
      lineContent,
      contextLines: {
        before,
        after,
      },
      originalLineNumbers: {
        start: startLine,
        end: endLine,
      },
    };
  }

  // Advanced comment validation with smart repositioning (delegated to CommentValidator)
  validateAndRepositionComment(
    comment: Comment,
    currentFileDiff: FileDiff
  ): {
    isValid: boolean;
    newPosition?: { startLine: number; endLine: number };
    status: 'current' | 'outdated' | 'moved';
    reason: string;
  } {
    return this.validator.validateAndRepositionComment(comment, currentFileDiff);
  }

  // Get detailed validation info for debugging (delegated to CommentValidator)
  getCommentValidationInfo(
    comment: Comment,
    currentFileDiff: FileDiff
  ): {
    valid: boolean;
    reason?: string;
    originalLines?: string;
    currentLines?: string;
  } {
    return this.validator.getCommentValidationInfo(comment, currentFileDiff);
  }

  // Get comments with advanced validation and repositioning
  getValidCommentsForDiff(fileDiffs: FileDiff[]): Comment[] {
    const allComments = this.getAllComments();
    const validComments: Comment[] = [];

    // Create a map for quick file lookup
    const fileDiffMap = new Map(fileDiffs.map(diff => [diff.filePath, diff]));

    for (const comment of allComments) {
      const fileDiff = fileDiffMap.get(comment.filePath);
      if (fileDiff) {
        const validation = this.validateAndRepositionComment(comment, fileDiff);

        if (validation.isValid) {
          // Update comment position if it moved
          if (validation.newPosition && validation.status === 'moved') {
            comment.startLine = validation.newPosition.startLine;
            comment.endLine = validation.newPosition.endLine;
          }

          // Update comment status
          comment.status = validation.status;
          validComments.push(comment);
        }
        // Note: Outdated comments are not included but could be shown separately
      }
    }

    return validComments;
  }

  // Get ALL comments including outdated ones (for debugging/review)
  getAllCommentsWithStatus(fileDiffs: FileDiff[]): Array<Comment & { validationInfo: any }> {
    const allComments = this.getAllComments();
    const commentsWithStatus: Array<Comment & { validationInfo: any }> = [];

    const fileDiffMap = new Map(fileDiffs.map(diff => [diff.filePath, diff]));

    for (const comment of allComments) {
      const fileDiff = fileDiffMap.get(comment.filePath);
      if (fileDiff) {
        const validation = this.validateAndRepositionComment(comment, fileDiff);
        commentsWithStatus.push({
          ...comment,
          validationInfo: validation,
        });
      } else {
        commentsWithStatus.push({
          ...comment,
          validationInfo: {
            isValid: false,
            status: 'outdated',
            reason: 'File not in current diff',
          },
        });
      }
    }

    return commentsWithStatus;
  }

  addComment(comment: Comment): void {
    const comments = this.getAllComments();
    comments.push(comment);
    this.saveComments(comments);
  }

  updateComment(id: string, newText: string, renderedHtml?: string): void {
    const comments = this.getAllComments();
    const comment = comments.find(c => c.id === id);
    if (comment) {
      comment.text = newText;
      if (renderedHtml !== undefined) {
        comment.renderedHtml = renderedHtml;
      }
      comment.timestamp = new Date().toISOString();
      this.saveComments(comments);
    }
  }

  deleteComment(id: string): void {
    const comments = this.getAllComments();
    const filteredComments = comments.filter(c => c && c.id !== id);
    this.saveComments(filteredComments);
  }

  getAllComments(): Comment[] {
    const stored = this.context.globalState.get<Comment[]>(CommentStorage.STORAGE_KEY);
    // Filter out any null/undefined comments and comments without required fields
    // Also filter out any comments without the required anchor structure
    return (stored || [])
      .filter(c => c && c.filePath && c.text && typeof c.startLine === 'number' && c.anchor)
      .map(c => ({
        ...c,
        actor: c.actor || 'user', // Default to 'user' for backward compatibility
      }));
  }

  // Get valid comments for a specific file in the current diff
  getValidCommentsForFile(filePath: string, fileDiff: FileDiff): Comment[] {
    const allComments = this.getAllComments().filter(comment => comment.filePath === filePath);
    return allComments.filter(comment => {
      const validation = this.validateAndRepositionComment(comment, fileDiff);
      return validation.isValid;
    });
  }

  clearAllComments(): void {
    this.saveComments([]);
  }

  private saveComments(comments: Comment[]): void {
    this.context.globalState.update(CommentStorage.STORAGE_KEY, comments);
  }
}
