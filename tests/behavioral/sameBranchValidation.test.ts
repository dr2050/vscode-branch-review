import { DiffMessageHandler } from '../../src/ui/messageHandlers/DiffMessageHandler';
import { GitBranchManager, GitDiffExecutor } from '../../src/services';

/**
 * BEHAVIOR: Same Branch Validation
 *
 * Tests that the extension properly validates and prevents comparing
 * a branch with itself to avoid infinite loading issues.
 */
describe('Same Branch Validation', () => {
  test('should prevent comparing branch with itself', async () => {
    // Create mock services
    const mockGitBranchManager = {
      getCurrentBranch: jest.fn().mockResolvedValue('main'),
    } as unknown as GitBranchManager;

    const mockGitDiffExecutor = {} as GitDiffExecutor;

    // Create a mock ReviewPanel with showError method
    const mockReviewPanel = {
      showError: jest.fn(),
      getCurrentBaseBranch: () => 'main',
    };

    // Create DiffMessageHandler
    const diffHandler = new DiffMessageHandler(
      mockGitBranchManager,
      mockGitDiffExecutor,
      '/mock/workspace',
      mockReviewPanel,
      () => {}, // updateCurrentDiff
      async () => {} // loadReviewContent
    );

    // Simulate user selecting main branch from dropdown when already on main
    await diffHandler.handleChangeBranch({ baseBranch: 'main' });

    // Should show error message instead of hanging
    expect(mockReviewPanel.showError).toHaveBeenCalledWith(
      expect.stringContaining('Cannot compare main with itself')
    );
  });

  test('should allow comparing different branches', async () => {
    // Create mock services
    const mockGitBranchManager = {
      getCurrentBranch: jest.fn().mockResolvedValue('feature-branch'),
    } as unknown as GitBranchManager;

    const mockGitDiffExecutor = {
      generateDiffFromBranch: jest.fn().mockResolvedValue([]),
    } as unknown as GitDiffExecutor;

    // Create a mock ReviewPanel
    const mockReviewPanel = {
      showError: jest.fn(),
      getCurrentBaseBranch: () => 'main',
    };

    const mockLoadReviewContent = jest.fn();

    // Create DiffMessageHandler
    const diffHandler = new DiffMessageHandler(
      mockGitBranchManager,
      mockGitDiffExecutor,
      '/mock/workspace',
      mockReviewPanel,
      () => {}, // updateCurrentDiff
      mockLoadReviewContent
    );

    // Simulate user selecting main branch from dropdown when on feature-branch
    await diffHandler.handleChangeBranch({ baseBranch: 'main' });

    // Should NOT show error message
    expect(mockReviewPanel.showError).not.toHaveBeenCalled();

    // Should proceed with normal diff generation
    expect(mockGitDiffExecutor.generateDiffFromBranch).toHaveBeenCalledWith(
      '/mock/workspace',
      'main'
    );
    expect(mockLoadReviewContent).toHaveBeenCalled();
  });

  test('should compare a selected current-branch commit to HEAD', async () => {
    const mockDiff = [
      {
        filePath: 'src/example.ts',
        status: 'modified' as const,
        oldContent: 'old',
        newContent: 'new',
        hunks: [],
      },
    ];
    const mockGitBranchManager = {
      getCurrentBranch: jest.fn().mockResolvedValue('feature-branch'),
      isCommitInCurrentBranchHistory: jest.fn().mockResolvedValue(true),
    } as unknown as GitBranchManager;

    const mockGitDiffExecutor = {
      generateDiffFromCommitToHead: jest.fn().mockResolvedValue(mockDiff),
    } as unknown as GitDiffExecutor;

    const mockReviewPanel = {
      showError: jest.fn(),
      getCurrentBaseBranch: () => 'main',
    };
    const mockUpdateCurrentDiff = jest.fn();
    const mockLoadReviewContent = jest.fn();

    const diffHandler = new DiffMessageHandler(
      mockGitBranchManager,
      mockGitDiffExecutor,
      '/mock/workspace',
      mockReviewPanel,
      mockUpdateCurrentDiff,
      mockLoadReviewContent
    );

    await diffHandler.handleChangeBranch({
      compareType: 'commit',
      commitHash: 'abc123def456',
    });

    expect(mockReviewPanel.showError).not.toHaveBeenCalled();
    expect(mockGitBranchManager.isCommitInCurrentBranchHistory).toHaveBeenCalledWith(
      '/mock/workspace',
      'abc123def456'
    );
    expect(mockGitDiffExecutor.generateDiffFromCommitToHead).toHaveBeenCalledWith(
      '/mock/workspace',
      'abc123def456'
    );
    expect(mockUpdateCurrentDiff).toHaveBeenCalledWith(mockDiff);
    expect(mockLoadReviewContent).toHaveBeenCalledWith(
      'feature-branch',
      'abc123def456',
      mockDiff,
      'commit'
    );
  });

  test('should reject commit comparison when the commit is not in current branch history', async () => {
    const mockGitBranchManager = {
      getCurrentBranch: jest.fn().mockResolvedValue('feature-branch'),
      isCommitInCurrentBranchHistory: jest.fn().mockResolvedValue(false),
    } as unknown as GitBranchManager;

    const mockGitDiffExecutor = {
      generateDiffFromCommitToHead: jest.fn(),
    } as unknown as GitDiffExecutor;

    const mockReviewPanel = {
      showError: jest.fn(),
      getCurrentBaseBranch: () => 'main',
    };
    const mockLoadReviewContent = jest.fn();

    const diffHandler = new DiffMessageHandler(
      mockGitBranchManager,
      mockGitDiffExecutor,
      '/mock/workspace',
      mockReviewPanel,
      () => {},
      mockLoadReviewContent
    );

    await diffHandler.handleChangeBranch({
      compareType: 'commit',
      commitHash: 'abc123def456',
    });

    expect(mockReviewPanel.showError).toHaveBeenCalledWith(
      expect.stringContaining('Please select a commit from the current branch history')
    );
    expect(mockGitDiffExecutor.generateDiffFromCommitToHead).not.toHaveBeenCalled();
    expect(mockLoadReviewContent).not.toHaveBeenCalled();
  });
});
