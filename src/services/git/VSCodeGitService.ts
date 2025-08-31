import { VSCodeGutterCalculator, LineMarker } from './VSCodeGutterCalculator';

// Re-export LineMarker for other modules
export { LineMarker };

/**
 * Service to get uncommitted line markers for files
 * Uses VSCode's actual diff algorithm via vscode-diff library
 */
export class VSCodeGitService {
  private gutterCalculator = new VSCodeGutterCalculator();

  /**
   * Get line markers for uncommitted changes in a file
   * Uses VSCode's actual Myers diff algorithm
   */
  async getLineMarkers(filePath: string, workspaceRoot?: string): Promise<LineMarker[]> {
    return this.gutterCalculator.getLineMarkers(filePath, workspaceRoot);
  }
}
