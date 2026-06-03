import { FileDiff } from '../../services';
import { WorkspaceHashGenerator } from '../../shared/WorkspaceHashGenerator';

/**
 * Manages review state - current diff, base branch, and warning messages
 * Separated from ReviewPanel for single responsibility
 */
export class ReviewStateManager {
  private currentDiff: FileDiff[] = [];
  private currentWarningMessage: string | undefined;
  private currentBaseBranch: string = 'main';
  private currentCompareType: 'branch' | 'commit' = 'branch';
  private workspaceRoot: string;

  constructor(workspaceRoot: string) {
    this.workspaceRoot = workspaceRoot;
    // Load persisted base branch on startup
    this.loadPersistedBaseBranch();
  }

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
    // Persist the selected base branch so MCP server can read it
    if (this.currentCompareType === 'branch') {
      this.persistBaseBranch(branch);
    }
  }

  getCurrentCompareType(): 'branch' | 'commit' {
    return this.currentCompareType;
  }

  setCurrentCompareType(compareType: 'branch' | 'commit'): void {
    this.currentCompareType = compareType;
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

  /**
   * Get the path to the base branch state file
   */
  private getBaseBranchStateFile(): string {
    const filename = WorkspaceHashGenerator.generateUniqueFilename(
      this.workspaceRoot,
      'branchReviewBaseBranch'
    );
    return `${this.workspaceRoot}/.vscode/${filename}`;
  }

  /**
   * Load the persisted base branch from file
   */
  private loadPersistedBaseBranch(): void {
    try {
      const fs = require('fs');
      const stateFile = this.getBaseBranchStateFile();

      if (fs.existsSync(stateFile)) {
        const data = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
        if (data.baseBranch) {
          this.currentBaseBranch = data.baseBranch;
        }
      }
    } catch (error) {
      // If loading fails, keep default 'main'
      console.warn('[ReviewStateManager] Failed to load persisted base branch:', error);
    }
  }

  /**
   * Persist the selected base branch to file so MCP server can read it
   */
  private persistBaseBranch(branch: string): void {
    try {
      const fs = require('fs');
      const path = require('path');
      const stateFile = this.getBaseBranchStateFile();

      // Ensure .vscode directory exists
      const dir = path.dirname(stateFile);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      // Write the base branch state
      const data = {
        baseBranch: branch,
        timestamp: new Date().toISOString(),
      };

      fs.writeFileSync(stateFile, JSON.stringify(data, null, 2));
    } catch (error) {
      console.warn('[ReviewStateManager] Failed to persist base branch:', error);
    }
  }
}
