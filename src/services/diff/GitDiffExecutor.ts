import { FileDiff } from '../index';
import { GitStatusChecker, GitBranchManager } from '../git';
import { VSCodeLineMarkerProcessor } from './VSCodeLineMarkerProcessor';
import { DiffProcessor } from './DiffProcessor';

/**
 * Executes git diff commands and coordinates diff generation
 * Focused on git operations and file content retrieval
 */
export class GitDiffExecutor {
  private vscodeLineMarkerProcessor = new VSCodeLineMarkerProcessor();
  private diffProcessor = new DiffProcessor();

  constructor(
    private gitStatusChecker: GitStatusChecker,
    private gitBranchManager: GitBranchManager
  ) {}

  async generateDiffFromBranch(workspaceRoot: string, baseBranch: string): Promise<FileDiff[]> {
    const git = this.gitStatusChecker.getGit(workspaceRoot);

    if (!baseBranch || baseBranch.trim() === '') {
      throw new Error('Base branch name cannot be empty or undefined');
    }

    try {
      // Use common ancestor to show only branch changes
      const commonAncestor = await this.gitBranchManager.getCommonAncestor(
        workspaceRoot,
        baseBranch
      );

      // Get list of changed files
      const diffSummary = await git.diffSummary([commonAncestor]);

      // Process files in parallel for better performance
      const fileProcessingPromises = diffSummary.files.map(async file => {
        const filePath = file.file;

        try {
          // Determine file status
          let status: 'added' | 'modified' | 'deleted' = 'modified';
          if ('insertions' in file && 'deletions' in file) {
            if (file.insertions > 0 && file.deletions === 0) {
              status = 'added';
            } else if (file.insertions === 0 && file.deletions > 0) {
              status = 'deleted';
            }
          }

          // Get file contents in parallel
          const [oldContent, newContent] = await Promise.all([
            this.getFileContentAtCommit(workspaceRoot, commonAncestor, filePath),
            this.getWorkingDirectoryContent(workspaceRoot, filePath),
          ]);

          // Process file contents into diff hunks
          const hunks = this.diffProcessor.processFileDiff(oldContent, newContent);

          return {
            filePath,
            status,
            oldContent,
            newContent,
            hunks,
          };
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : String(error);
          console.warn(`Failed to process file ${filePath}:`, errorMessage);
          // Return a minimal diff entry for failed files so the process continues
          return {
            filePath,
            status: 'modified' as const,
            oldContent: '',
            newContent: '',
            hunks: [],
          };
        }
      });

      const fileDiffs = await Promise.all(fileProcessingPromises);

      // Apply VSCode-compatible line markers using the actual VSCode diff algorithm
      const fileDiffsWithMarkers = await this.vscodeLineMarkerProcessor.applyLineMarkers(
        fileDiffs,
        workspaceRoot
      );

      return fileDiffsWithMarkers;
    } catch (error) {
      const errorMessage = `Failed to generate diff from branch '${baseBranch}' in workspace '${workspaceRoot}'`;
      console.error(errorMessage, error);

      // Re-throw with better context for user-facing error messages
      const originalMessage = error instanceof Error ? error.message : String(error);
      const enhancedError = new Error(`${errorMessage}: ${originalMessage}`);
      if (error instanceof Error && error.stack) {
        enhancedError.stack = error.stack;
      }
      throw enhancedError;
    }
  }

  async generateDiffFromMain(workspaceRoot: string): Promise<FileDiff[]> {
    const mainBranch = await this.gitBranchManager.getMainBranch(workspaceRoot);
    return this.generateDiffFromBranch(workspaceRoot, mainBranch);
  }

  /**
   * Get file content at a specific commit (replaces FileContentReader.getFileContentAtCommit)
   */
  private async getFileContentAtCommit(
    workspaceRoot: string,
    commit: string,
    filePath: string
  ): Promise<string> {
    const git = this.gitStatusChecker.getGit(workspaceRoot);
    try {
      return await git.show([`${commit}:${filePath}`]);
    } catch (error) {
      // Log warning but don't fail - file might be new or deleted
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.warn(
        `Could not get content for ${filePath} at commit ${commit.substring(0, 8)}:`,
        errorMessage
      );
      return '';
    }
  }

  /**
   * Get working directory content (replaces FileContentReader.getWorkingDirectoryContent)
   */
  private async getWorkingDirectoryContent(
    workspaceRoot: string,
    filePath: string
  ): Promise<string> {
    try {
      const fs = require('fs').promises;
      const path = require('path');
      const fullPath = path.join(workspaceRoot, filePath);
      return await fs.readFile(fullPath, 'utf8');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.warn(`Failed to read file ${filePath}:`, errorMessage);
      return '';
    }
  }
}
