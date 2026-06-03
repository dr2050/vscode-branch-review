import * as path from 'path';
import * as vscode from 'vscode';
import {
  setupWorkspaceFileWatcher,
  shouldIgnoreWorkspaceFileChange,
} from '../src/workspaceFileWatcher';
import { WorkspaceHashGenerator } from '../src/shared';

describe('Workspace file watcher', () => {
  const workspaceRoot = '/mock/workspace';
  let consoleLogSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();
  });

  afterEach(() => {
    jest.useRealTimers();
    consoleLogSpy.mockRestore();
  });

  test('refreshes diffs when a workspace file changes', () => {
    jest.useFakeTimers();
    const onWorkspaceFilesChanged = jest.fn();

    setupWorkspaceFileWatcher(workspaceRoot, onWorkspaceFilesChanged);
    const watcher = (vscode.workspace.createFileSystemWatcher as jest.Mock).mock.results[0]
      .value as any;

    expect(vscode.workspace.createFileSystemWatcher).toHaveBeenCalledWith(
      expect.objectContaining({ base: workspaceRoot, pattern: '**/*' })
    );

    watcher.__onDidChange({ fsPath: path.join(workspaceRoot, 'src', 'file.ts') });

    expect(onWorkspaceFilesChanged).not.toHaveBeenCalled();
    jest.runOnlyPendingTimers();

    expect(onWorkspaceFilesChanged).toHaveBeenCalledTimes(1);
  });

  test('coalesces rapid workspace file changes into one diff refresh', () => {
    jest.useFakeTimers();
    const onWorkspaceFilesChanged = jest.fn();
    setupWorkspaceFileWatcher(workspaceRoot, onWorkspaceFilesChanged);
    const watcher = (vscode.workspace.createFileSystemWatcher as jest.Mock).mock.results[0]
      .value as any;

    watcher.__onDidChange({ fsPath: path.join(workspaceRoot, 'src', 'file.ts') });
    watcher.__onDidCreate({ fsPath: path.join(workspaceRoot, 'src', 'newFile.ts') });
    watcher.__onDidDelete({ fsPath: path.join(workspaceRoot, 'src', 'oldFile.ts') });

    jest.runOnlyPendingTimers();

    expect(onWorkspaceFilesChanged).toHaveBeenCalledTimes(1);
  });

  test('queues one follow-up refresh when files change during an active refresh', async () => {
    jest.useFakeTimers();
    let resolveFirstRefresh: (() => void) | undefined;
    const onWorkspaceFilesChanged = jest
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<void>(resolve => {
            resolveFirstRefresh = resolve;
          })
      )
      .mockResolvedValue(undefined);

    setupWorkspaceFileWatcher(workspaceRoot, onWorkspaceFilesChanged);
    const watcher = (vscode.workspace.createFileSystemWatcher as jest.Mock).mock.results[0]
      .value as any;

    watcher.__onDidChange({ fsPath: path.join(workspaceRoot, 'src', 'file.ts') });
    jest.runOnlyPendingTimers();
    await Promise.resolve();

    watcher.__onDidChange({ fsPath: path.join(workspaceRoot, 'src', 'newFile.ts') });
    jest.runOnlyPendingTimers();
    await Promise.resolve();

    expect(onWorkspaceFilesChanged).toHaveBeenCalledTimes(1);

    resolveFirstRefresh?.();
    await Promise.resolve();
    await Promise.resolve();

    expect(onWorkspaceFilesChanged).toHaveBeenCalledTimes(2);
  });

  test('does not refresh diffs for comment storage or git metadata changes', () => {
    jest.useFakeTimers();
    const onWorkspaceFilesChanged = jest.fn();
    setupWorkspaceFileWatcher(workspaceRoot, onWorkspaceFilesChanged);
    const watcher = (vscode.workspace.createFileSystemWatcher as jest.Mock).mock.results[0]
      .value as any;
    const internalFilePaths = getBranchReviewInternalFilePaths(workspaceRoot);

    internalFilePaths.forEach(filePath => {
      watcher.__onDidChange({ fsPath: filePath });
    });
    watcher.__onDidCreate({ fsPath: path.join(workspaceRoot, '.git', 'index.lock') });
    watcher.__onDidDelete({ fsPath: path.join(workspaceRoot, '.git', 'refs', 'heads', 'main') });
    jest.runOnlyPendingTimers();

    expect(onWorkspaceFilesChanged).not.toHaveBeenCalled();
  });

  test('disposes watcher event subscriptions and pending refresh timer', () => {
    jest.useFakeTimers();
    const onWorkspaceFilesChanged = jest.fn();
    const disposable = setupWorkspaceFileWatcher(workspaceRoot, onWorkspaceFilesChanged);
    const watcher = (vscode.workspace.createFileSystemWatcher as jest.Mock).mock.results[0]
      .value as any;

    watcher.__onDidChange({ fsPath: path.join(workspaceRoot, 'src', 'file.ts') });
    disposable.dispose();
    jest.runOnlyPendingTimers();

    expect(onWorkspaceFilesChanged).not.toHaveBeenCalled();
    expect(watcher.__eventDisposables.onDidCreate.dispose).toHaveBeenCalledTimes(1);
    expect(watcher.__eventDisposables.onDidChange.dispose).toHaveBeenCalledTimes(1);
    expect(watcher.__eventDisposables.onDidDelete.dispose).toHaveBeenCalledTimes(1);
    expect(watcher.dispose).toHaveBeenCalledTimes(1);
  });

  test('identifies ignored workspace file changes', () => {
    const internalFilePaths = getBranchReviewInternalFilePaths(workspaceRoot);

    internalFilePaths.forEach(filePath => {
      expect(
        shouldIgnoreWorkspaceFileChange(workspaceRoot, internalFilePaths, {
          fsPath: filePath,
        } as vscode.Uri)
      ).toBe(true);
    });
    expect(
      shouldIgnoreWorkspaceFileChange(workspaceRoot, internalFilePaths, {
        fsPath: path.join(workspaceRoot, '.git', 'index'),
      } as vscode.Uri)
    ).toBe(true);
    expect(
      shouldIgnoreWorkspaceFileChange(workspaceRoot, internalFilePaths, {
        fsPath: path.join(workspaceRoot, 'src', 'extension.ts'),
      } as vscode.Uri)
    ).toBe(false);
  });
});

function getBranchReviewInternalFilePaths(workspaceRoot: string): string[] {
  return [
    WorkspaceHashGenerator.generateStorageFilename(workspaceRoot),
    WorkspaceHashGenerator.generateUniqueFilename(workspaceRoot, 'branchReviewBaseBranch'),
    'branch-review-notifications.json',
  ].map(filename => path.join(workspaceRoot, '.vscode', filename));
}
