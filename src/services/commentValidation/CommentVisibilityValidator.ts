import { FileDiff } from '../index';
import { GitBranchManager } from '../git/GitBranchManager';

/**
 * Comment Visibility Validator
 * Single responsibility: Validate that comments are placed on lines visible in the diff
 */
export class CommentVisibilityValidator {
  constructor(
    private gitBranchManager: GitBranchManager,
    private workspaceRoot: string
  ) {}

  /**
   * Validate that comment lines are visible in the diff
   */
  async validate(
    commentArgs: any,
    commentIndex: number,
    reviewStateManager: any
  ): Promise<FileDiff | undefined> {
    // ARCHITECTURAL DECISION: Use the EXACT same diff calculation as the webview for validation
    // This ensures AI can only comment on lines that are actually visible to users in the VSCode extension
    // Single source of truth: GitDiffExecutor.generateDiffFromBranch() used by DiffMessageHandler
    let fileDiff: FileDiff | undefined;

    try {
      const { GitDiffExecutor, GitStatusChecker } = await import('../index');
      const gitStatusChecker = new GitStatusChecker();
      const gitDiffExecutor = new GitDiffExecutor(gitStatusChecker, this.gitBranchManager);

      const baseBranch = reviewStateManager?.getCurrentBaseBranch() || 'main';
      const currentDiff = await gitDiffExecutor.generateDiffFromBranch(
        this.workspaceRoot,
        baseBranch
      );
      fileDiff = currentDiff.find((f: FileDiff) => f.filePath === commentArgs.filePath);
    } catch (error) {
      // Fallback to reviewStateManager for test environments or when GitDiffExecutor fails
      console.warn(
        'GitDiffExecutor failed, falling back to reviewStateManager:',
        error instanceof Error ? error.message : String(error)
      );
      const currentDiff = reviewStateManager?.getCurrentDiff?.() || [];
      fileDiff = currentDiff.find((f: FileDiff) => f.filePath === commentArgs.filePath);
    }

    if (fileDiff) {
      // Check if the commented lines are visible in the diff
      const startLine = commentArgs.startLine;
      const endLine = commentArgs.endLine || commentArgs.startLine;

      if (!this.areLineNumbersVisibleInDiff(fileDiff, startLine, endLine)) {
        // Find the nearest visible line for suggestion
        const visibleLines = new Set<number>();
        for (const hunk of fileDiff.hunks || []) {
          for (const line of hunk.lines || []) {
            if (line.newLineNumber && line.newLineNumber > 0) {
              visibleLines.add(line.newLineNumber);
            }
          }
        }

        let nearestVisibleLine = null;
        let minDistance = Infinity;
        for (const visibleLine of visibleLines) {
          const distance = Math.abs(visibleLine - startLine);
          if (distance < minDistance) {
            minDistance = distance;
            nearestVisibleLine = visibleLine;
          }
        }

        const suggestion = nearestVisibleLine
          ? ` Consider commenting on line ${nearestVisibleLine} instead and mention the invisible line in your comment.`
          : '';

        throw new Error(
          `Lines ${startLine}${endLine !== startLine ? `-${endLine}` : ''} in '${commentArgs.filePath}' are not visible in the diff.${suggestion} Tip: Use get_branch_comparison to see which lines are modified.`
        );
      }
    }

    return fileDiff;
  }

  /**
   * Check if line numbers are visible in the diff view
   * Only changed lines and their context (±3 lines) are visible
   */
  private areLineNumbersVisibleInDiff(fileDiff: any, startLine: number, endLine: number): boolean {
    // Get all visible line numbers from the diff hunks
    const visibleLines = new Set<number>();

    for (const hunk of fileDiff.hunks || []) {
      // Add all lines in the hunk (changed lines + context)
      for (const line of hunk.lines || []) {
        if (line.newLineNumber && line.newLineNumber > 0) {
          visibleLines.add(line.newLineNumber);
        }
      }
    }

    // Check if all requested lines are visible
    for (let lineNum = startLine; lineNum <= endLine; lineNum++) {
      if (!visibleLines.has(lineNum)) {
        return false;
      }
    }

    return true;
  }
}
