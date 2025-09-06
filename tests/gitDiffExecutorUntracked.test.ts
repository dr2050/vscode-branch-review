import { GitDiffExecutor } from '../src/services/diff/GitDiffExecutor';
import { GitStatusChecker, GitBranchManager, UnTrackedFileDetector } from '../src/services/git';
import { TestGitRepo } from './helpers/testHelper';

describe('GitDiffExecutor - Untracked Files Integration', () => {
  let testRepo: TestGitRepo;
  let gitDiffExecutor: GitDiffExecutor;
  let unTrackedFileDetector: UnTrackedFileDetector;

  beforeEach(async () => {
    testRepo = new TestGitRepo();
    await testRepo.init();

    // Create services with real implementations
    const gitStatusChecker = new GitStatusChecker();
    const gitBranchManager = new GitBranchManager();
    unTrackedFileDetector = new UnTrackedFileDetector(gitStatusChecker);

    // Create GitDiffExecutor with UnTrackedFileDetector
    gitDiffExecutor = new GitDiffExecutor(
      gitStatusChecker,
      gitBranchManager,
      unTrackedFileDetector
    );
  });

  afterEach(async () => {
    await testRepo.cleanup();
  });

  describe('generateDiffFromBranch with untracked files', () => {
    it('should include untracked files in diff results', async () => {
      // Arrange - Create a committed file and an untracked file
      await testRepo.createFileWithCommittedContent('existing.txt', 'This file is tracked');
      await testRepo.modifyFile('existing.txt', 'This file is modified');

      // Create untracked file (not committed)
      await testRepo.createFile('untracked.js', 'console.log("This is untracked");');

      // Act - Generate diff from main branch
      const fileDiffs = await gitDiffExecutor.generateDiffFromBranch(
        testRepo.getWorkspaceRoot(),
        'main'
      );

      // Assert - Should include both tracked and untracked files
      expect(fileDiffs).toHaveLength(2);

      // Find the tracked file diff
      const trackedFileDiff = fileDiffs.find(diff => diff.filePath === 'existing.txt');
      expect(trackedFileDiff).toBeDefined();
      expect(trackedFileDiff!.status).toBe('modified');
      expect(trackedFileDiff!.oldContent).toBe('This file is tracked');
      expect(trackedFileDiff!.newContent).toBe('This file is modified');

      // Find the untracked file diff
      const untrackedFileDiff = fileDiffs.find(diff => diff.filePath === 'untracked.js');
      expect(untrackedFileDiff).toBeDefined();
      expect(untrackedFileDiff!.status).toBe('added');
      expect(untrackedFileDiff!.oldContent).toBe(''); // Empty for untracked files
      expect(untrackedFileDiff!.newContent).toBe('console.log("This is untracked");');
      expect(untrackedFileDiff!.hunks.length).toBeGreaterThan(0); // Should have diff hunks
    });

    it('should handle multiple untracked files', async () => {
      // Arrange - Create a main branch first with an initial commit
      await testRepo.createFileWithCommittedContent('initial.txt', 'Initial commit');

      // Create multiple untracked files
      await testRepo.createFile('untracked1.ts', 'export const test1 = "hello";');
      await testRepo.createFile('untracked2.js', 'function test2() { return 42; }');
      await testRepo.createFile('folder/untracked3.txt', 'Some text content');

      // Act
      const fileDiffs = await gitDiffExecutor.generateDiffFromBranch(
        testRepo.getWorkspaceRoot(),
        'main'
      );

      // Assert - Should have initial file + 3 untracked files = 4 total, but initial file won't be in diff since it's not changed
      expect(fileDiffs).toHaveLength(3);

      const untrackedFiles = fileDiffs.filter(diff => diff.status === 'added');
      expect(untrackedFiles).toHaveLength(3);

      const filePaths = untrackedFiles.map(diff => diff.filePath).sort();
      expect(filePaths).toEqual(['folder/untracked3.txt', 'untracked1.ts', 'untracked2.js']);

      // All untracked files should have empty oldContent
      untrackedFiles.forEach(diff => {
        expect(diff.oldContent).toBe('');
        expect(diff.newContent.length).toBeGreaterThan(0);
      });
    });

    it('should work when no untracked files exist', async () => {
      // Arrange - Only create tracked files
      await testRepo.createFileWithCommittedContent('tracked.txt', 'Original content');
      await testRepo.modifyFile('tracked.txt', 'Modified content');

      // Act
      const fileDiffs = await gitDiffExecutor.generateDiffFromBranch(
        testRepo.getWorkspaceRoot(),
        'main'
      );

      // Assert - Should only have the modified tracked file
      expect(fileDiffs).toHaveLength(1);
      expect(fileDiffs[0].filePath).toBe('tracked.txt');
      expect(fileDiffs[0].status).toBe('modified');
    });

    it('should work when only untracked files exist', async () => {
      // Arrange - Create a main branch first with an initial commit, then add untracked files
      await testRepo.createFileWithCommittedContent('initial.txt', 'Initial commit');
      await testRepo.createFile('only-untracked.md', '# This is untracked');

      // Act
      const fileDiffs = await gitDiffExecutor.generateDiffFromBranch(
        testRepo.getWorkspaceRoot(),
        'main'
      );

      // Assert - Should only have the untracked file
      expect(fileDiffs).toHaveLength(1);
      expect(fileDiffs[0].filePath).toBe('only-untracked.md');
      expect(fileDiffs[0].status).toBe('added');
      expect(fileDiffs[0].oldContent).toBe('');
      expect(fileDiffs[0].newContent).toBe('# This is untracked');
    });
  });
});
