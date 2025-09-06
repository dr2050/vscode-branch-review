import { FileDiff, DiffHunk } from '../index';
import { AdvancedLinesDiffComputer } from 'vscode-diff';
import { DiffHunkConverter } from './DiffHunkConverter';
import { DiffStatsCalculator } from './DiffStatsCalculator';

// Constants for diff processing
const DIFF_CONSTANTS = {
  MAX_COMPUTATION_TIME_MS: 5000,
} as const;

/**
 * Processes raw file content into structured diff data
 * Focused on diff computation and conversion logic
 */
export class DiffProcessor {
  private hunkConverter = new DiffHunkConverter();

  /**
   * Process file contents into diff hunks
   */
  processFileDiff(oldContent: string, newContent: string): DiffHunk[] {
    // Handle edge cases
    if (!oldContent && !newContent) {
      return [];
    }

    const { oldLines, newLines } = this.prepareContentLines(oldContent, newContent);
    const diff = this.computeVSCodeDiff(oldLines, newLines);

    if (!diff || !diff.changes || diff.changes.length === 0) {
      return [];
    }

    return this.hunkConverter.convertDiffChangesToHunks(diff.changes, oldLines, newLines);
  }

  /**
   * Calculate diff statistics using VSCode diff changes
   * Reuses the same logic as VSCodeGutterCalculator
   */
  calculateDiffStats(
    oldContent: string,
    newContent: string
  ): {
    addedLines: number;
    removedLines: number;
    modifiedLines: number;
  } {
    // Handle edge cases
    if (!oldContent && !newContent) {
      return { addedLines: 0, removedLines: 0, modifiedLines: 0 };
    }

    const { oldLines, newLines } = this.prepareContentLines(oldContent, newContent);
    const diff = this.computeVSCodeDiff(oldLines, newLines);

    if (!diff || !diff.changes || diff.changes.length === 0) {
      return { addedLines: 0, removedLines: 0, modifiedLines: 0 };
    }

    return DiffStatsCalculator.calculateStats(diff.changes);
  }

  /**
   * Prepare content strings into line arrays for diff processing
   */
  private prepareContentLines(
    oldContent: string,
    newContent: string
  ): {
    oldLines: string[];
    newLines: string[];
  } {
    const safeOldContent = oldContent || '';
    const safeNewContent = newContent || '';

    return {
      oldLines: safeOldContent.split('\n'),
      newLines: safeNewContent.split('\n'),
    };
  }

  /**
   * Compute diff using VSCode's diff algorithm
   */
  private computeVSCodeDiff(oldLines: string[], newLines: string[]) {
    const diffComputer = new AdvancedLinesDiffComputer();

    return diffComputer.computeDiff(oldLines, newLines, {
      ignoreTrimWhitespace: false, // Be strict to match git behavior
      maxComputationTimeMs: DIFF_CONSTANTS.MAX_COMPUTATION_TIME_MS,
      computeMoves: false,
    });
  }
}
