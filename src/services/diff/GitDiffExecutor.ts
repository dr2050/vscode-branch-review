import { FileDiff } from '../index';
import { GitStatusChecker } from '../git/GitStatusChecker';
import { GitBranchManager } from '../git/GitBranchManager';
import { UnTrackedFileDetector } from '../git/UnTrackedFileDetector';
import { DiffProcessor } from './DiffProcessor';
import { VSCodeLineMarkerProcessor } from './VSCodeLineMarkerProcessor';

/**
 * Executes git diff commands and coordinates diff generation
 * Focused on git operations and file content retrieval
 */
export class GitDiffExecutor {
  private vscodeLineMarkerProcessor = new VSCodeLineMarkerProcessor();
  private diffProcessor = new DiffProcessor();

  constructor(
    private gitStatusChecker: GitStatusChecker,
    private gitBranchManager: GitBranchManager,
    private unTrackedFileDetector?: UnTrackedFileDetector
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

      // Get list of changed files (tracked files only)
      const diffSummary = await git.diffSummary([commonAncestor]);

      // Get untracked files if detector is available
      const untrackedFiles = this.unTrackedFileDetector
        ? await this.unTrackedFileDetector.getUntrackedFiles(workspaceRoot)
        : [];

      // Process tracked files in parallel for better performance
      const trackedFileProcessingPromises = diffSummary.files.map(async file => {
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

      // Process untracked files in parallel
      const untrackedFileProcessingPromises = untrackedFiles.map(async filePath => {
        try {
          // For untracked files: oldContent is empty, newContent is file content
          const newContent = await this.getWorkingDirectoryContent(workspaceRoot, filePath);
          const hunks = this.diffProcessor.processFileDiff('', newContent);

          return {
            filePath,
            status: 'added' as const,
            oldContent: '',
            newContent,
            hunks,
          };
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : String(error);
          console.warn(`Failed to process untracked file ${filePath}:`, errorMessage);
          // Return a minimal diff entry for failed files so the process continues
          return {
            filePath,
            status: 'added' as const,
            oldContent: '',
            newContent: '',
            hunks: [],
          };
        }
      });

      // Wait for both tracked and untracked file processing to complete
      const [trackedFileDiffs, untrackedFileDiffs] = await Promise.all([
        Promise.all(trackedFileProcessingPromises),
        Promise.all(untrackedFileProcessingPromises),
      ]);

      // Combine tracked and untracked file diffs
      const fileDiffs = [...trackedFileDiffs, ...untrackedFileDiffs];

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

  async generateDiffFromCommitToHead(workspaceRoot: string, commitHash: string): Promise<FileDiff[]> {
    const git = this.gitStatusChecker.getGit(workspaceRoot);

    if (!commitHash || commitHash.trim() === '') {
      throw new Error('Commit hash cannot be empty or undefined');
    }

    try {
      const diffSummary = await git.diffSummary([`${commitHash}..HEAD`]);

      const trackedFileProcessingPromises = diffSummary.files.map(async file => {
        const filePath = file.file;

        try {
          let status: 'added' | 'modified' | 'deleted' = 'modified';
          if ('insertions' in file && 'deletions' in file) {
            if (file.insertions > 0 && file.deletions === 0) {
              status = 'added';
            } else if (file.insertions === 0 && file.deletions > 0) {
              status = 'deleted';
            }
          }

          const [oldContent, newContent] = await Promise.all([
            this.getFileContentAtCommit(workspaceRoot, commitHash, filePath),
            this.getFileContentAtCommit(workspaceRoot, 'HEAD', filePath),
          ]);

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
          return {
            filePath,
            status: 'modified' as const,
            oldContent: '',
            newContent: '',
            hunks: [],
          };
        }
      });

      return Promise.all(trackedFileProcessingPromises);
    } catch (error) {
      const errorMessage = `Failed to generate diff from commit '${commitHash}' to HEAD in workspace '${workspaceRoot}'`;
      console.error(errorMessage, error);

      const originalMessage = error instanceof Error ? error.message : String(error);
      const enhancedError = new Error(`${errorMessage}: ${originalMessage}`);
      if (error instanceof Error && error.stack) {
        enhancedError.stack = error.stack;
      }
      throw enhancedError;
    }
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
