import { FileDiff, DiffLine } from '../../services/index';
import { VSCodeGitService, LineMarker } from '../../services/git/VSCodeGitService';

/**
 * Processor that applies VSCode-compatible line markers to diff lines
 * Uses the actual VSCode diff algorithm via vscode-diff library
 */
export class VSCodeLineMarkerProcessor {
  private gitService = new VSCodeGitService();

  /**
   * Apply VSCode-compatible line markers to file diffs
   */
  async applyLineMarkers(fileDiffs: FileDiff[], workspaceRoot?: string): Promise<FileDiff[]> {
    const processedFileDiffs = await Promise.all(
      fileDiffs.map(async fileDiff => {
        await this.applyLineMarkersToFile(fileDiff, workspaceRoot);
        return fileDiff;
      })
    );
    return processedFileDiffs;
  }

  /**
   * Apply line markers to a single file diff
   */
  private async applyLineMarkersToFile(fileDiff: FileDiff, workspaceRoot?: string): Promise<void> {
    try {
      const lineMarkers = await this.gitService.getLineMarkers(fileDiff.filePath, workspaceRoot);
      if (lineMarkers.length === 0) return;

      const allLines = fileDiff.hunks.flatMap((hunk: any) => hunk.lines);

      for (const marker of lineMarkers) {
        // Find all lines with matching newLineNumber
        const matchingLines = allLines.filter((line: DiffLine) => this.isTargetLine(line, marker));

        if (matchingLines.length > 0) {
          // Apply to the first matching line that doesn't already have a marker, or first line if all have markers
          const targetLine = matchingLines.find(line => !line.lineMarker) || matchingLines[0];
          targetLine.lineMarker = {
            type: this.convertMarkerType(marker.type),
            visible: true,
            style: marker.type === 'deleted' ? 'triangle' : 'line',
          };
        }
      }
    } catch (error) {
      console.error(`Error applying line markers for ${fileDiff.filePath}:`, error);
    }
  }

  /**
   * Check if a diff line matches the target line marker
   *
   * Simple approach: Just match by newLineNumber regardless of marker type or line type
   * VSCode line markers specify absolute line numbers in the current file view
   */
  private isTargetLine(line: DiffLine, marker: LineMarker): boolean {
    return line.newLineNumber === marker.line;
  }

  /**
   * Convert marker type to our internal format
   */
  private convertMarkerType(
    type: 'added' | 'modified' | 'deleted'
  ): 'added' | 'modified' | 'deleted' {
    return type; // Direct mapping
  }
}
