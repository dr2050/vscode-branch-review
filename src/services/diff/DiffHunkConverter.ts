import { DiffHunk, DiffLine } from '../index';

// Constants for diff processing
const DIFF_CONSTANTS = {
  CONTEXT_SIZE: 3,
} as const;

/**
 * Converts VSCode diff changes to our hunk format
 * Focused on the conversion logic between different diff representations
 */
export class DiffHunkConverter {
  /**
   * Convert VSCode diff changes to our hunk format
   */
  convertDiffChangesToHunks(
    changes: readonly any[],
    oldLines: string[],
    newLines: string[]
  ): DiffHunk[] {
    const hunks: DiffHunk[] = [];

    for (const change of changes) {
      const hunk = this.createHunkFromChange(change, oldLines, newLines);
      if (hunk.lines.length > 0) {
        hunks.push(hunk);
      }
    }

    return hunks;
  }

  /**
   * Create a single hunk from a VSCode diff change
   */
  private createHunkFromChange(change: any, oldLines: string[], newLines: string[]): DiffHunk {
    const originalRange = change.originalRange;
    const modifiedRange = change.modifiedRange;

    const { beforeContextLines, afterContextLines } = this.calculateContextBoundaries(
      originalRange,
      modifiedRange,
      oldLines,
      newLines
    );

    const hunk: DiffHunk = {
      oldStart: Math.max(1, originalRange.startLineNumber - beforeContextLines),
      oldLines: originalRange.length + beforeContextLines + afterContextLines,
      newStart: Math.max(1, modifiedRange.startLineNumber - beforeContextLines),
      newLines: modifiedRange.length + beforeContextLines + afterContextLines,
      lines: [],
    };

    // Add context lines before the change
    this.addContextLinesBefore(
      hunk,
      originalRange,
      modifiedRange,
      beforeContextLines,
      oldLines,
      newLines
    );

    // Handle the actual changes
    this.addChangeLines(hunk, originalRange, modifiedRange, oldLines, newLines);

    // Add context lines after the change
    this.addContextLinesAfter(
      hunk,
      originalRange,
      modifiedRange,
      afterContextLines,
      oldLines,
      newLines
    );

    return hunk;
  }

  /**
   * Calculate context boundaries for a diff change
   */
  private calculateContextBoundaries(
    originalRange: any,
    modifiedRange: any,
    oldLines: string[],
    newLines: string[]
  ): { beforeContextLines: number; afterContextLines: number } {
    const beforeContextLines = Math.min(
      DIFF_CONSTANTS.CONTEXT_SIZE,
      originalRange.startLineNumber - 1,
      modifiedRange.startLineNumber - 1
    );

    const afterContextLines = Math.min(
      DIFF_CONSTANTS.CONTEXT_SIZE,
      oldLines.length - originalRange.endLineNumberExclusive + 1,
      newLines.length - modifiedRange.endLineNumberExclusive + 1
    );

    return { beforeContextLines, afterContextLines };
  }

  /**
   * Add context lines before the change
   */
  private addContextLinesBefore(
    hunk: DiffHunk,
    originalRange: any,
    modifiedRange: any,
    beforeContextLines: number,
    oldLines: string[],
    newLines: string[]
  ): void {
    for (let i = 0; i < beforeContextLines; i++) {
      const oldLineNum = originalRange.startLineNumber - beforeContextLines + i;
      const newLineNum = modifiedRange.startLineNumber - beforeContextLines + i;

      if (this.isValidLineRange(oldLineNum, newLineNum, oldLines.length, newLines.length)) {
        hunk.lines.push({
          type: 'unchanged',
          content: oldLines[oldLineNum - 1] || '',
          oldLineNumber: oldLineNum,
          newLineNumber: newLineNum,
        });
      }
    }
  }

  /**
   * Add the actual change lines (additions, deletions, modifications)
   */
  private addChangeLines(
    hunk: DiffHunk,
    originalRange: any,
    modifiedRange: any,
    oldLines: string[],
    newLines: string[]
  ): void {
    if (originalRange.isEmpty && !modifiedRange.isEmpty) {
      // Pure addition
      this.addAdditionLines(hunk, modifiedRange, newLines);
    } else if (!originalRange.isEmpty && modifiedRange.isEmpty) {
      // Pure deletion
      this.addDeletionLines(hunk, originalRange, oldLines);
    } else if (!originalRange.isEmpty && !modifiedRange.isEmpty) {
      // Modification - show as remove + add
      this.addDeletionLines(hunk, originalRange, oldLines);
      this.addAdditionLines(hunk, modifiedRange, newLines);
    }
  }

  /**
   * Add addition lines to hunk
   */
  private addAdditionLines(hunk: DiffHunk, modifiedRange: any, newLines: string[]): void {
    for (
      let line = modifiedRange.startLineNumber;
      line < modifiedRange.endLineNumberExclusive;
      line++
    ) {
      hunk.lines.push({
        type: 'added',
        content: newLines[line - 1] || '',
        newLineNumber: line,
      });
    }
  }

  /**
   * Add deletion lines to hunk
   */
  private addDeletionLines(hunk: DiffHunk, originalRange: any, oldLines: string[]): void {
    for (
      let line = originalRange.startLineNumber;
      line < originalRange.endLineNumberExclusive;
      line++
    ) {
      hunk.lines.push({
        type: 'removed',
        content: oldLines[line - 1] || '',
        oldLineNumber: line,
      });
    }
  }

  /**
   * Add context lines after the change
   */
  private addContextLinesAfter(
    hunk: DiffHunk,
    originalRange: any,
    modifiedRange: any,
    afterContextLines: number,
    oldLines: string[],
    newLines: string[]
  ): void {
    for (let i = 0; i < afterContextLines; i++) {
      const oldLineNum = originalRange.endLineNumberExclusive + i;
      const newLineNum = modifiedRange.endLineNumberExclusive + i;

      if (oldLineNum <= oldLines.length && newLineNum <= newLines.length) {
        hunk.lines.push({
          type: 'unchanged',
          content: oldLines[oldLineNum - 1] || '',
          oldLineNumber: oldLineNum,
          newLineNumber: newLineNum,
        });
      }
    }
  }

  /**
   * Check if line numbers are within valid range
   */
  private isValidLineRange(
    oldLineNum: number,
    newLineNum: number,
    oldLinesLength: number,
    newLinesLength: number
  ): boolean {
    return (
      oldLineNum >= 1 &&
      newLineNum >= 1 &&
      oldLineNum <= oldLinesLength &&
      newLineNum <= newLinesLength
    );
  }
}
