import { FileDiff } from '../../services';

/**
 * Manages review state - current diff, base branch, and warning messages
 * Separated from ReviewPanel for single responsibility
 */
export class ReviewStateManager {
  private currentDiff: FileDiff[] = [];
  private currentWarningMessage: string | undefined;
  private currentBaseBranch: string = 'main';

  getCurrentDiff(): FileDiff[] {
    return this.currentDiff;
  }

  setCurrentDiff(diff: FileDiff[]): void {
    this.currentDiff = diff;
  }

  getCurrentBaseBranch(): string {
    return this.currentBaseBranch;
  }

  setCurrentBaseBranch(branch: string): void {
    this.currentBaseBranch = branch;
  }

  getCurrentWarningMessage(): string | undefined {
    return this.currentWarningMessage;
  }

  setCurrentWarningMessage(message: string | undefined): void {
    this.currentWarningMessage = message;
  }

  /**
   * Calculate diff statistics from current diff
   */
  calculateDiffStats(): { added: number; removed: number } {
    let added = 0;
    let removed = 0;

    this.currentDiff.forEach(fileDiff => {
      fileDiff.hunks.forEach(hunk => {
        hunk.lines.forEach(line => {
          if (line.type === 'added') added++;
          else if (line.type === 'removed') removed++;
        });
      });
    });

    return { added, removed };
  }
}
