import * as crypto from 'crypto';

/**
 * Generates a consistent hash for a workspace path
 * Used to create unique identifiers for MCP servers and storage files
 */
export class WorkspaceHashGenerator {
  /**
   * Generate an 8-character hash from workspace path
   */
  static generateHash(workspacePath: string): string {
    return crypto.createHash('md5').update(workspacePath).digest('hex').substring(0, 8);
  }

  /**
   * Generate MCP server name for a workspace
   */
  static generateMCPServerName(workspacePath: string): string {
    const hash = this.generateHash(workspacePath);
    return `branch-review-${hash}`;
  }

  /**
   * Generate storage filename for a workspace
   */
  static generateStorageFilename(workspacePath: string): string {
    const hash = this.generateHash(workspacePath);
    return `branchReviewComments-${hash}.json`;
  }

  /**
   * Generate a unique filename with hash for any file type
   * @param workspacePath - The workspace path to generate hash from
   * @param baseName - The base name without extension (e.g., 'branchReviewBaseBranch')
   * @returns Unique filename like 'branchReviewBaseBranch-i1y289hnasjh.json'
   */
  static generateUniqueFilename(workspacePath: string, baseName: string): string {
    const hash = this.generateHash(workspacePath);
    return `${baseName}-${hash}.json`;
  }
}
