import { GitBranchManager, GitDiffExecutor } from '../src/services';

describe('Simple Git Services Test', () => {
  test('GitBranchManager can be instantiated', () => {
    const gitBranchManager = new GitBranchManager();
    expect(gitBranchManager).toBeDefined();
    expect(typeof gitBranchManager.getCurrentBranch).toBe('function');
    expect(typeof gitBranchManager.getMainBranch).toBe('function');
  });

  test('GitDiffExecutor can be instantiated', () => {
    // This test just verifies the classes exist and can be imported
    expect(GitDiffExecutor).toBeDefined();
  });
});
