import * as vscode from 'vscode';
import { AdvancedLinesDiffComputer } from 'vscode-diff';

export interface LineMarker {
  line: number; // 1-based line number in current file
  type: 'added' | 'modified' | 'deleted';
}

/**
 * VSCode-compatible gutter calculator using the actual vscode-diff library
 * This implements the same Myers diff algorithm that VSCode uses internally
 */
export class VSCodeGutterCalculator {
  /**
   * Calculate line markers for a file by comparing HEAD vs working directory
   * Uses the same vscode-diff library that VSCode uses internally
   */
  async getLineMarkers(filePath: string, workspaceRoot?: string): Promise<LineMarker[]> {
    try {
      // Get both file contents
      const originalContent = await this.getFileContentFromHEAD(filePath, workspaceRoot);
      const currentContent = await this.getCurrentFileContent(filePath, workspaceRoot);

      if (originalContent === null && currentContent === null) {
        return []; // File doesn't exist anywhere
      }

      if (originalContent === null) {
        // New file - all lines are additions
        return this.calculateAdditionsOnly(currentContent!);
      }

      if (currentContent === null) {
        // Deleted file - show deletion at line 1
        return [{ line: 1, type: 'deleted' }];
      }

      // Use VSCode's diff algorithm
      return this.calculateDiffWithVSCodeAlgorithm(originalContent, currentContent);
    } catch (error) {
      console.error('Error calculating line markers:', error);
      return [];
    }
  }

  /**
   * Get file content from HEAD commit
   */
  private async getFileContentFromHEAD(
    filePath: string,
    workspaceRoot?: string
  ): Promise<string | null> {
    try {
      const { exec } = require('child_process');
      const { promisify } = require('util');
      const execAsync = promisify(exec);

      // Use provided workspace root for tests, otherwise use VSCode workspace
      let cwd: string;
      if (workspaceRoot) {
        cwd = workspaceRoot;
      } else {
        const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
        if (!workspaceFolder) {
          return null;
        }
        cwd = workspaceFolder.uri.fsPath;
      }

      const { stdout } = await execAsync(`git show HEAD:"${filePath}"`, {
        cwd,
      });

      return stdout;
    } catch (error) {
      // File doesn't exist in HEAD
      return null;
    }
  }

  /**
   * Get current file content from working directory
   */
  private async getCurrentFileContent(
    filePath: string,
    workspaceRoot?: string
  ): Promise<string | null> {
    try {
      // Use provided workspace root for tests, otherwise use VSCode workspace
      let basePath: string;
      if (workspaceRoot) {
        basePath = workspaceRoot;
      } else {
        const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
        if (!workspaceFolder) {
          return null;
        }
        basePath = workspaceFolder.uri.fsPath;
      }

      const fs = require('fs');
      const path = require('path');
      const fullPath = path.join(basePath, filePath);

      const content = fs.readFileSync(fullPath, 'utf8');
      return content;
    } catch (error) {
      // File doesn't exist or can't be read
      return null;
    }
  }

  /**
   * Calculate decorations for new file (all additions)
   */
  private calculateAdditionsOnly(content: string): LineMarker[] {
    const lines = content.split('\n');
    const markers: LineMarker[] = [];

    for (let i = 0; i < lines.length; i++) {
      markers.push({
        line: i + 1,
        type: 'added',
      });
    }

    return markers;
  }

  /**
   * Use VSCode's actual diff algorithm to calculate line markers
   * This is the same algorithm VSCode uses for gutter decorations
   */
  private calculateDiffWithVSCodeAlgorithm(
    originalContent: string,
    currentContent: string
  ): LineMarker[] {
    const originalLines = originalContent.split('\n');
    const currentLines = currentContent.split('\n');

    // Use VSCode's AdvancedLinesDiffComputer (same as VSCode internal)
    const diffComputer = new AdvancedLinesDiffComputer();

    const diff = diffComputer.computeDiff(originalLines, currentLines, {
      ignoreTrimWhitespace: true,
      maxComputationTimeMs: 5000,
      computeMoves: false,
    });

    const markers: LineMarker[] = [];

    for (const change of diff.changes) {
      const originalRange = change.originalRange;
      const modifiedRange = change.modifiedRange;

      if (originalRange.isEmpty && !modifiedRange.isEmpty) {
        // Pure addition
        for (
          let line = modifiedRange.startLineNumber;
          line < modifiedRange.endLineNumberExclusive;
          line++
        ) {
          markers.push({
            line: line,
            type: 'added',
          });
        }
      } else if (!originalRange.isEmpty && modifiedRange.isEmpty) {
        // Pure deletion - show at the line where it would be in current file
        // For deletions, the marker should appear at the corresponding position in the modified file
        markers.push({
          line: modifiedRange.startLineNumber,
          type: 'deleted',
        });
      } else if (!originalRange.isEmpty && !modifiedRange.isEmpty) {
        // Modification - lines changed
        for (
          let line = modifiedRange.startLineNumber;
          line < modifiedRange.endLineNumberExclusive;
          line++
        ) {
          markers.push({
            line: line,
            type: 'modified',
          });
        }
      }
    }

    return markers;
  }
}
