/**
 * Utility for calculating diff statistics from VSCode diff changes
 * Reuses the same classification logic as VSCodeGutterCalculator
 */
export class DiffStatsCalculator {
  /**
   * Calculate diff statistics from VSCode diff changes
   * Uses the same logic as VSCodeGutterCalculator for consistency
   */
  static calculateStats(changes: readonly any[]): {
    addedLines: number;
    removedLines: number;
    modifiedLines: number;
  } {
    let addedLines = 0;
    let removedLines = 0;
    let modifiedLines = 0;

    for (const change of changes) {
      const originalRange = change.originalRange;
      const modifiedRange = change.modifiedRange;

      if (originalRange.isEmpty && !modifiedRange.isEmpty) {
        // Pure addition - same logic as VSCodeGutterCalculator
        addedLines += modifiedRange.length;
      } else if (!originalRange.isEmpty && modifiedRange.isEmpty) {
        // Pure deletion - same logic as VSCodeGutterCalculator
        removedLines += originalRange.length;
      } else if (!originalRange.isEmpty && !modifiedRange.isEmpty) {
        // Modification - same logic as VSCodeGutterCalculator
        // Count as modifications (both old and new lines are present)
        modifiedLines += Math.max(originalRange.length, modifiedRange.length);
      }
    }

    return {
      addedLines,
      removedLines,
      modifiedLines,
    };
  }
}
