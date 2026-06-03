import * as path from 'path';
import * as vscode from 'vscode';
import { WorkspaceHashGenerator } from './shared';

const WORKSPACE_DIFF_REFRESH_DEBOUNCE_MS = 250;

export function setupWorkspaceFileWatcher(
  workspaceRoot: string,
  onWorkspaceFilesChanged: () => void | Promise<void>,
  debounceMs = WORKSPACE_DIFF_REFRESH_DEBOUNCE_MS
): vscode.Disposable {
  const internalFilePaths = getBranchReviewInternalFilePaths(workspaceRoot);
  const watcher = vscode.workspace.createFileSystemWatcher(
    new vscode.RelativePattern(workspaceRoot, '**/*')
  );
  let refreshTimer: ReturnType<typeof setTimeout> | undefined;
  let refreshInProgress = false;
  let pendingRefresh = false;

  const refreshWorkspaceDiff = async () => {
    if (refreshInProgress) {
      pendingRefresh = true;
      return;
    }

    refreshInProgress = true;

    try {
      do {
        pendingRefresh = false;
        console.log('[FileWatcher] Workspace file changed, refreshing diff');
        await onWorkspaceFilesChanged();
      } while (pendingRefresh);
    } finally {
      refreshInProgress = false;
    }
  };

  const scheduleWorkspaceFileChange = (uri: vscode.Uri) => {
    if (shouldIgnoreWorkspaceFileChange(workspaceRoot, internalFilePaths, uri)) {
      return;
    }

    if (refreshTimer) {
      clearTimeout(refreshTimer);
    }

    refreshTimer = setTimeout(() => {
      refreshTimer = undefined;
      refreshWorkspaceDiff().catch(error => {
        console.error('[FileWatcher] Failed to refresh workspace diff:', error);
      });
    }, debounceMs);
  };

  const eventDisposables = [
    watcher.onDidCreate(scheduleWorkspaceFileChange),
    watcher.onDidChange(scheduleWorkspaceFileChange),
    watcher.onDidDelete(scheduleWorkspaceFileChange),
  ];

  return {
    dispose: () => {
      if (refreshTimer) {
        clearTimeout(refreshTimer);
        refreshTimer = undefined;
      }
      eventDisposables.forEach(disposable => disposable.dispose());
      watcher.dispose();
    },
  };
}

export function shouldIgnoreWorkspaceFileChange(
  workspaceRoot: string,
  internalFilePaths: string[],
  uri: vscode.Uri
): boolean {
  const fsPath = uri.fsPath;
  const relativePath = path.relative(workspaceRoot, fsPath);

  if (relativePath === '.git' || relativePath.startsWith(`.git${path.sep}`)) {
    return true;
  }

  return internalFilePaths.some(filePath => path.resolve(fsPath) === path.resolve(filePath));
}

function getBranchReviewInternalFilePaths(workspaceRoot: string): string[] {
  return [
    WorkspaceHashGenerator.generateStorageFilename(workspaceRoot),
    WorkspaceHashGenerator.generateUniqueFilename(workspaceRoot, 'branchReviewBaseBranch'),
    'branch-review-notifications.json',
  ].map(filename => path.join(workspaceRoot, '.vscode', filename));
}
