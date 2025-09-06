import { WorkspaceHashGenerator } from '../../shared/WorkspaceHashGenerator';

/**
 * Utility to read the base branch selected in the UI
 * Used by MCP server to respect the UI dropdown selection
 */
export class BaseBranchReader {
  /**
   * Read the base branch selected in the UI from the persisted state file
   */
  static getSelectedBaseBranch(workspaceRoot: string): string | null {
    try {
      const fs = require('fs');
      const filename = WorkspaceHashGenerator.generateUniqueFilename(
        workspaceRoot,
        'branchReviewBaseBranch'
      );
      const stateFile = `${workspaceRoot}/.vscode/${filename}`;

      if (fs.existsSync(stateFile)) {
        const data = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
        return data.baseBranch || null;
      }
    } catch (error) {
      console.warn('[BaseBranchReader] Failed to read selected base branch:', error);
    }

    return null;
  }
}
