import { FileDiff } from '../../services';
import { SyntaxHighlighter } from '../SyntaxHighlighter';
import {
  fileDiffTemplate,
  diffTableTemplate,
  hunkHeaderTemplate,
  unchangedRowTemplate,
  changedRowTemplate,
  lineMarkerTemplate,
  emptyDiffTemplate,
  dirtyIndicatorTemplate,
  branchItemTemplate,
  fileTreeTemplate,
  fileTreeToggleButtonTemplate,
} from '../templates';

/**
 * Handles dynamic diff content generation and statistics
 * Focused on creating HTML content from diff data
 */
export class DiffContentGenerator {
  /**
   * Generate diff statistics HTML with appropriate styling
   */
  generateDiffStatsHtml(data: {
    diffStats: { added: number; removed: number };
    isLoading?: boolean;
  }): string {
    return data.isLoading
      ? 'Calculating...'
      : `<span style="color: #1a7f37; font-weight: bold;">+${data.diffStats.added}</span> <span style="color: #d1242f; font-weight: bold;">-${data.diffStats.removed}</span>`;
  }

  /**
   * Generate changes description based on what's included
   */
  generateChangesDescription(
    hasUncommittedChanges?: boolean,
    uncommittedFilesCount?: number
  ): string {
    if (hasUncommittedChanges && uncommittedFilesCount && uncommittedFilesCount > 0) {
      return dirtyIndicatorTemplate(uncommittedFilesCount);
    } else {
      return '';
    }
  }

  /**
   * Generate current branch display with dirty indicator (like ZSH)
   */
  generateCurrentBranchDisplay(
    currentBranch: string,
    hasUncommittedChanges?: boolean,
    uncommittedFilesCount?: number
  ): string {
    return currentBranch;
  }

  /**
   * Generate branch options HTML for dropdown
   */
  generateBranchOptions(allBranches: string[], baseBranch: string): string {
    if (!allBranches.length) return branchItemTemplate(baseBranch, true);

    return allBranches
      .map(branch => {
        const isSelected = branch === baseBranch;
        return branchItemTemplate(branch, isSelected, true);
      })
      .join('');
  }

  /**
   * Generate empty diff message when no differences are found
   */
  generateEmptyDiffMessage(): string {
    return emptyDiffTemplate();
  }

  /**
   * Generate complete diff HTML from FileDiff array
   */
  generateDiffHTML(diff: FileDiff[]): string {
    if (!diff.length) {
      return this.generateEmptyDiffMessage();
    }

    try {
      // Generate file tree data
      const fileTreeData = diff.map(file => ({
        filePath: file.filePath,
        addedLines: file.hunks.reduce(
          (sum, hunk) => sum + hunk.lines.filter(line => line.type === 'added').length,
          0
        ),
        removedLines: file.hunks.reduce(
          (sum, hunk) => sum + hunk.lines.filter(line => line.type === 'removed').length,
          0
        ),
      }));

      // Generate file tree sidebar HTML
      const fileTreeHtml = fileTreeTemplate({ files: fileTreeData });

      // Generate diff content
      const diffContent = diff.map((file: FileDiff) => this.renderFileDiff(file)).join('');

      // Combine file tree and diff content
      return fileTreeHtml + diffContent;
    } catch (error) {
      // Fallback to basic rendering if there's an issue
      console.warn('Line marker processing failed, falling back to basic rendering:', error);
      return diff.map(file => this.renderFileDiff(file)).join('');
    }
  }

  /**
   * Generate file tree toggle button for header
   */
  generateFileTreeButton(diff: FileDiff[]): string {
    if (!diff.length) {
      return ''; // No button if no files
    }

    return fileTreeToggleButtonTemplate(diff.length);
  }

  /**
   * Calculate diff statistics from FileDiff array
   */
  static calculateDiffStats(diff: FileDiff[]): { added: number; removed: number } {
    let added = 0;
    let removed = 0;

    diff.forEach(file => {
      file.hunks.forEach(hunk => {
        hunk.lines.forEach(line => {
          if (line.type === 'added') added++;
          else if (line.type === 'removed') removed++;
        });
      });
    });

    return { added, removed };
  }

  private renderFileDiff(file: FileDiff): string {
    const addedLines = file.hunks.reduce(
      (sum, hunk) => sum + hunk.lines.filter(line => line.type === 'added').length,
      0
    );
    const removedLines = file.hunks.reduce(
      (sum, hunk) => sum + hunk.lines.filter(line => line.type === 'removed').length,
      0
    );

    return fileDiffTemplate({
      filePath: file.filePath,
      addedLines,
      removedLines,
      tableContent: this.renderUnifiedTable(file),
    });
  }

  private renderUnifiedTable(file: FileDiff): string {
    const rows = this.renderTableRows(file);

    return diffTableTemplate({
      filePath: file.filePath,
      rows,
    });
  }

  private renderTableRows(file: FileDiff): string {
    const rows: string[] = [];

    for (const hunk of file.hunks) {
      // Add hunk header
      rows.push(hunkHeaderTemplate(this.generateHunkHeader(hunk)));

      let oldLine = hunk.oldStart;
      let newLine = hunk.newStart;
      let i = 0;

      while (i < hunk.lines.length) {
        const line = hunk.lines[i];

        if (line.type === 'unchanged') {
          const result = this.renderUnchangedRow(file, line, oldLine, newLine);
          rows.push(result.html);
          oldLine = result.oldLine;
          newLine = result.newLine;
          i++;
        } else {
          const result = this.renderChangedRows(file, hunk, i, oldLine, newLine);
          rows.push(...result.htmlRows);
          i = result.nextIndex;
          oldLine = result.oldLine;
          newLine = result.newLine;
        }
      }
    }

    return rows.join('');
  }

  private generateHunkHeader(hunk: any): string {
    return `@@ -${hunk.oldStart},${
      hunk.oldLines || hunk.lines.filter((l: any) => l.type !== 'added').length
    } +${hunk.newStart},${
      hunk.newLines || hunk.lines.filter((l: any) => l.type !== 'removed').length
    } @@`;
  }

  private renderUnchangedRow(
    file: FileDiff,
    line: any,
    oldLine: number,
    newLine: number
  ): {
    html: string;
    oldLine: number;
    newLine: number;
  } {
    // Generate line marker for unchanged lines (e.g., triangle markers for deletions)
    let lineMarker = '';
    if (line.lineMarker?.visible) {
      lineMarker = lineMarkerTemplate(line.lineMarker.type, line.lineMarker.style);
    }

    const highlightedContent = SyntaxHighlighter.addSyntaxHighlighting(line.content, file.filePath);
    const newLineId = `${file.filePath}:new:${newLine}`;

    const html = unchangedRowTemplate({
      filePath: file.filePath,
      oldLine: oldLine,
      newLine: newLine,
      content: line.content,
      lineMarker,
    });

    return {
      html,
      oldLine: oldLine + 1,
      newLine: newLine + 1,
    };
  }

  private renderChangedRows(
    file: FileDiff,
    hunk: any,
    startIndex: number,
    oldLine: number,
    newLine: number
  ): {
    htmlRows: string[];
    nextIndex: number;
    oldLine: number;
    newLine: number;
  } {
    const { removedLines, addedLines, nextIndex } = this.collectConsecutiveLines(
      hunk.lines,
      startIndex
    );
    const maxLines = Math.max(removedLines.length, addedLines.length);
    const htmlRows: string[] = [];

    let currentOldLine = oldLine;
    let currentNewLine = newLine;

    for (let i = 0; i < maxLines; i++) {
      const removedLine = removedLines[i];
      const addedLine = addedLines[i];

      // Skip rendering rows that only contain uncommitted deletions
      if (removedLine && !addedLine && removedLine.isUncommitted) {
        currentOldLine++; // Still increment line counter
        continue; // Skip rendering this row
      }

      const rowData = this.processLineContent(
        file,
        removedLine,
        addedLine,
        currentOldLine,
        currentNewLine
      );

      // Generate line marker for changed lines
      const lineMarker = this.generateLineMarker(addedLine, removedLine);
      const newContentAttrs = this.generateNewContentAttrs(addedLine, lineMarker);

      htmlRows.push(
        changedRowTemplate({
          rowClass: rowData.rowClass,
          lineId: rowData.newLineId
            ? `data-line-id="${rowData.newLineId}" data-selection-target="selectableRow"`
            : '',
          oldLineNum: rowData.oldLineNum,
          oldContent: rowData.oldContent,
          newLineNum: rowData.newLineNum,
          newContent: rowData.newContent,
          newLineAttrs: rowData.newLineId
            ? `data-line-number="${rowData.newLineNum}" data-action="click->selection#select"`
            : '',
          newContentAttrs:
            `${rowData.newLineId ? `data-line-number="${rowData.newLineNum}" data-action="click->selection#select"` : ''} ${newContentAttrs}`.trim(),
          lineMarker,
        })
      );

      if (removedLine) currentOldLine++;
      if (addedLine) currentNewLine++;
    }

    return {
      htmlRows,
      nextIndex,
      oldLine: currentOldLine,
      newLine: currentNewLine,
    };
  }

  private collectConsecutiveLines(
    lines: any[],
    startIndex: number
  ): {
    removedLines: any[];
    addedLines: any[];
    nextIndex: number;
  } {
    const removedLines: any[] = [];
    const addedLines: any[] = [];
    let i = startIndex;

    // Collect consecutive removed lines
    while (i < lines.length && lines[i].type === 'removed') {
      removedLines.push(lines[i]);
      i++;
    }

    // Collect consecutive added lines
    while (i < lines.length && lines[i].type === 'added') {
      addedLines.push(lines[i]);
      i++;
    }

    return { removedLines, addedLines, nextIndex: i };
  }

  private processLineContent(
    file: FileDiff,
    removedLine: any,
    addedLine: any,
    oldLine: number,
    newLine: number
  ): {
    oldLineNum: string;
    oldContent: string;
    newLineNum: string;
    newContent: string;
    newLineId: string;
    rowClass: string;
  } {
    let oldLineNum = '';
    let oldContent = '';
    let newLineNum = '';
    let newContent = '';
    let newLineId = '';
    let rowClass = '';

    if (removedLine) {
      oldLineNum = oldLine.toString();
      const highlightedOldContent = SyntaxHighlighter.addSyntaxHighlighting(
        removedLine.content,
        file.filePath
      );
      oldContent = `<pre class="code-font" style="margin: 0; white-space: pre-wrap; font-family: inherit;">${highlightedOldContent}</pre>`;
    }

    if (addedLine) {
      newLineNum = newLine.toString();
      const highlightedNewContent = SyntaxHighlighter.addSyntaxHighlighting(
        addedLine.content,
        file.filePath
      );
      newContent = `<button class="br-comment-btn" data-line-number="${newLine}" data-action="click->comment#addComment">+</button><pre class="code-font" style="margin: 0; white-space: pre-wrap; font-family: inherit;">${highlightedNewContent}</pre>`;
      newLineId = `${file.filePath}:new:${newLine}`;
    }

    // Determine row class
    if (removedLine && addedLine) {
      rowClass = 'br-line-modified';
    } else if (removedLine) {
      rowClass = 'br-line-removed';
    } else if (addedLine) {
      rowClass = 'br-line-added';
    }

    return {
      oldLineNum,
      oldContent,
      newLineNum,
      newContent,
      newLineId,
      rowClass,
    };
  }

  private generateLineMarker(addedLine: any, removedLine: any): string {
    let lineMarker = '';
    if (addedLine?.lineMarker?.visible) {
      lineMarker = lineMarkerTemplate(addedLine.lineMarker.type, addedLine.lineMarker.style);
    } else if (removedLine?.lineMarker?.visible) {
      lineMarker = lineMarkerTemplate(removedLine.lineMarker.type, removedLine.lineMarker.style);
    }
    return lineMarker;
  }

  private generateNewContentAttrs(addedLine: any, lineMarker: string): string {
    const attrs = [];
    if (addedLine?.isUncommitted) {
      attrs.push('data-uncommitted="true"');
    }

    // Add border class when this line has a deletion triangle marker
    if (
      lineMarker.includes('br-line-marker-deleted') &&
      lineMarker.includes('br-deletion-triangle')
    ) {
      attrs.push('data-has-deletion-border="true"');
    }

    return attrs.join(' ');
  }
}
