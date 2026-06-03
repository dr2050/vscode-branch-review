import { GitDiffExecutor } from '../src/services/diff/GitDiffExecutor';
import { GitBranchManager, GitStatusChecker } from '../src/services';

describe('GitDiffExecutor - Commit Compare', () => {
  test('generates a diff from the selected commit to HEAD', async () => {
    const git = {
      diffSummary: jest.fn().mockResolvedValue({
        files: [{ file: 'src/example.ts', insertions: 1, deletions: 1 }],
      }),
      show: jest.fn(async ([ref]: string[]) => {
        if (ref === 'abc123def456:src/example.ts') {
          return 'old value\n';
        }
        if (ref === 'HEAD:src/example.ts') {
          return 'new value\n';
        }
        return '';
      }),
    };
    const gitStatusChecker = {
      getGit: jest.fn().mockReturnValue(git),
    } as unknown as GitStatusChecker;
    const gitBranchManager = {} as GitBranchManager;
    const executor = new GitDiffExecutor(gitStatusChecker, gitBranchManager);

    const diff = await executor.generateDiffFromCommitToHead('/mock/workspace', 'abc123def456');

    expect(git.diffSummary).toHaveBeenCalledWith(['abc123def456..HEAD']);
    expect(git.show).toHaveBeenCalledWith(['abc123def456:src/example.ts']);
    expect(git.show).toHaveBeenCalledWith(['HEAD:src/example.ts']);
    expect(diff).toHaveLength(1);
    expect(diff[0]).toMatchObject({
      filePath: 'src/example.ts',
      status: 'modified',
      oldContent: 'old value\n',
      newContent: 'new value\n',
    });
  });
});
