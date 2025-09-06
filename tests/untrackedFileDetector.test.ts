import { UnTrackedFileDetector } from '../src/services/git/UnTrackedFileDetector';
import { GitStatusChecker } from '../src/services/git/GitStatusChecker';

describe('UnTrackedFileDetector', () => {
  let unTrackedFileDetector: UnTrackedFileDetector;
  let mockGitStatusChecker: jest.Mocked<GitStatusChecker>;
  let mockGit: any;

  beforeEach(() => {
    // Create mock git instance
    mockGit = {
      status: jest.fn(),
    };

    // Create mock GitStatusChecker
    mockGitStatusChecker = {
      getGit: jest.fn().mockReturnValue(mockGit),
    } as any;

    unTrackedFileDetector = new UnTrackedFileDetector(mockGitStatusChecker);
  });

  describe('getUntrackedFiles', () => {
    it('should return untracked files from git status', async () => {
      // Arrange
      const workspaceRoot = '/test/workspace';
      const mockStatus = {
        not_added: ['newFile1.ts', 'newFile2.js', 'folder/newFile3.txt'],
        files: [],
        staged: [],
        modified: [],
        deleted: [],
      };
      mockGit.status.mockResolvedValue(mockStatus);

      // Act
      const result = await unTrackedFileDetector.getUntrackedFiles(workspaceRoot);

      // Assert
      expect(mockGitStatusChecker.getGit).toHaveBeenCalledWith(workspaceRoot);
      expect(mockGit.status).toHaveBeenCalled();
      expect(result).toEqual(['newFile1.ts', 'newFile2.js', 'folder/newFile3.txt']);
    });

    it('should return empty array when no untracked files exist', async () => {
      // Arrange
      const workspaceRoot = '/test/workspace';
      const mockStatus = {
        not_added: [],
        files: [],
        staged: [],
        modified: [],
        deleted: [],
      };
      mockGit.status.mockResolvedValue(mockStatus);

      // Act
      const result = await unTrackedFileDetector.getUntrackedFiles(workspaceRoot);

      // Assert
      expect(result).toEqual([]);
    });

    it('should handle git status errors gracefully', async () => {
      // Arrange
      const workspaceRoot = '/test/workspace';
      mockGit.status.mockRejectedValue(new Error('Git status failed'));

      // Act & Assert
      await expect(unTrackedFileDetector.getUntrackedFiles(workspaceRoot)).rejects.toThrow(
        'Git status failed'
      );
    });
  });
});
