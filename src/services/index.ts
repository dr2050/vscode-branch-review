// Services barrel export
export * from './abstractions';
export * from './comments';
export * from './communication';
export * from './constants';
export * from './git';
export * from './diff';
export * from './markdown';
export * from './factories';
export * from './ai';
export * from './ui';

// Core interfaces (moved from gitService.ts)
export interface FileDiff {
  filePath: string;
  status: 'added' | 'modified' | 'deleted';
  oldContent: string;
  newContent: string;
  hunks: DiffHunk[];
}

export interface DiffHunk {
  oldStart: number;
  oldLines: number;
  newStart: number;
  newLines: number;
  lines: DiffLine[];
}

export interface DiffLine {
  type: 'added' | 'removed' | 'unchanged';
  content: string;
  oldLineNumber?: number;
  newLineNumber?: number;
  isUncommitted?: boolean; // Mark if this line is from uncommitted changes
  existedInBase?: boolean; // Mark if this line existed in the base branch (main)
  // Line marker for visual indicators (added directly, no Enhanced types needed)
  lineMarker?: {
    type: 'added' | 'modified' | 'deleted';
    visible: boolean;
    style?: 'line' | 'triangle'; // For deletion markers: 'line' for HEAD lines, 'triangle' for non-HEAD lines
  };
}
