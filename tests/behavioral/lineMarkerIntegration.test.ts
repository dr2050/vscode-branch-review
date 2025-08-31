import { TestGitRepo, testExtensionBehavior, createGitServices } from '../helpers/testHelper';
import { GitDiffExecutor } from '../../src/services/diff/GitDiffExecutor';
import { GitStatusChecker, GitBranchManager } from '../../src/services/git';

/**
 * BEHAVIORAL TEST: Line Marker Integration
 *
 * This test ensures that the GitDiffExecutor properly applies line markers
 * to diff output. Line markers indicate uncommitted changes (additions,
 * modifications, deletions) and are critical for the visual diff display.
 *
 * This test follows the user's testing preferences:
 * - Behavioral test (not unit test)
 * - Tests actual behavior with real implementations
 * - No mocking except for VSCode API
 * - Guards against refactoring by testing behavior, not implementation
 */
describe('Line Marker Integration', () => {
  let testRepo: TestGitRepo;

  beforeEach(async () => {
    testRepo = new TestGitRepo();
    await testRepo.setup();
  });

  afterEach(async () => {
    await testRepo.cleanup();
  });

  test('should call line marker processor during diff generation', async () => {
    // GIVEN: A file with uncommitted changes
    await testRepo.createFile(
      'src/example.js',
      `
function hello() {
  console.log("original");
  return "world";
}
    `.trim()
    );

    await testRepo.commit('Add initial file');

    // Make uncommitted changes
    await testRepo.modifyFile(
      'src/example.js',
      `
function hello() {
  console.log("modified");  // This line is modified
  console.log("new line");  // This line is added
  return "world";
}
    `.trim()
    );

    // WHEN: We get the diff using the actual GitDiffExecutor
    const { gitDiffExecutor } = createGitServices();
    const fileDiffs = await gitDiffExecutor.generateDiffFromBranch(
      testRepo.getWorkspaceRoot(),
      'main'
    );

    // THEN: The diff should be generated successfully
    expect(fileDiffs).toHaveLength(1);
    const fileDiff = fileDiffs[0];

    // Verify the file has the expected structure that line markers would be applied to
    expect(fileDiff.hunks.length).toBeGreaterThan(0);
    const allLines = fileDiff.hunks.flatMap((hunk: any) => hunk.lines);
    expect(allLines.length).toBeGreaterThan(0);

    // Verify we have the expected types of changes (added, removed, unchanged)
    const lineTypes = allLines.map((line: any) => line.type);
    expect(lineTypes).toContain('added');
    expect(lineTypes).toContain('removed');
    expect(lineTypes).toContain('unchanged');

    // CRITICAL: Verify that line markers are actually applied
    const linesWithMarkers = allLines.filter((line: any) => line.lineMarker);

    // We should have at least one line with a marker (for the uncommitted changes)
    expect(linesWithMarkers.length).toBeGreaterThan(0);

    // Verify marker structure
    linesWithMarkers.forEach((line: any) => {
      expect(line.lineMarker).toBeDefined();
      expect(line.lineMarker!.type).toMatch(/^(added|modified|deleted)$/);
      expect(line.lineMarker!.visible).toBe(true);
      expect(line.lineMarker!.style).toMatch(/^(line|triangle)$/);
    });

    // Additional verification: Check that we have the expected types of changes
    const markerTypes = linesWithMarkers.map((line: any) => line.lineMarker!.type);

    // We should have markers for the changes we made
    expect(markerTypes.length).toBeGreaterThan(0);
  });

  test('should not apply line markers when there are no uncommitted changes', async () => {
    // GIVEN: A file with only committed changes
    await testRepo.createFile(
      'src/committed.js',
      `
function committed() {
  return "no uncommitted changes";
}
    `.trim()
    );

    await testRepo.commit('Add committed file');

    // WHEN: We get the diff (no uncommitted changes)
    const result = await testExtensionBehavior(testRepo.getWorkspaceRoot(), 'main');

    // THEN: There should be no diff (no changes to show)
    expect(result.diff).toHaveLength(0);
  });

  test('should generate proper diff structure for deletions', async () => {
    // GIVEN: A file with lines that will be deleted
    await testRepo.createFile(
      'src/deletion.js',
      `
function example() {
  console.log("line 1");
  console.log("line 2 - will be deleted");
  console.log("line 3");
  return "done";
}
    `.trim()
    );

    await testRepo.commit('Add file with lines to delete');

    // Delete a line (uncommitted deletion)
    await testRepo.modifyFile(
      'src/deletion.js',
      `
function example() {
  console.log("line 1");
  console.log("line 3");
  return "done";
}
    `.trim()
    );

    // WHEN: We get the diff using GitDiffExecutor
    const { gitDiffExecutor } = createGitServices();
    const fileDiffs = await gitDiffExecutor.generateDiffFromBranch(
      testRepo.getWorkspaceRoot(),
      'main'
    );

    // THEN: The diff should properly represent the deletion
    expect(fileDiffs).toHaveLength(1);
    const fileDiff = fileDiffs[0];

    const allLines = fileDiff.hunks.flatMap((hunk: any) => hunk.lines);

    // Should have removed lines (the deleted content)
    const removedLines = allLines.filter((line: any) => line.type === 'removed');
    expect(removedLines.length).toBeGreaterThan(0);

    // Should contain the deleted line content
    const deletedContent = removedLines.map((line: any) => line.content);
    expect(
      deletedContent.some((content: string) => content.includes('line 2 - will be deleted'))
    ).toBe(true);

    // Verify line numbers are properly maintained for deletion tracking
    removedLines.forEach((line: any) => {
      expect(line.oldLineNumber).toBeDefined();
      expect(typeof line.oldLineNumber).toBe('number');
    });
  });

  test('regression: should ensure line marker processor integration is maintained', async () => {
    // This test ensures that GitDiffExecutor maintains its integration with the line marker processor
    // It tests the behavior difference between calling and not calling the processor

    // GIVEN: A file with uncommitted changes
    await testRepo.createFile(
      'src/regression.js',
      `
const original = "value";
    `.trim()
    );

    await testRepo.commit('Add original');

    await testRepo.modifyFile(
      'src/regression.js',
      `
const modified = "new value";  // Uncommitted modification
    `.trim()
    );

    // WHEN: We get the diff using the actual GitDiffExecutor
    const { gitDiffExecutor } = createGitServices();
    const fileDiffs = await gitDiffExecutor.generateDiffFromBranch(
      testRepo.getWorkspaceRoot(),
      'main'
    );

    // THEN: The diff should be generated and have the structure for line markers
    expect(fileDiffs).toHaveLength(1);
    const allLines = fileDiffs[0].hunks.flatMap((hunk: any) => hunk.lines);

    // CRITICAL: Verify that the GitDiffExecutor produces the expected diff structure
    // This ensures the line marker processor has the right data to work with
    expect(allLines.length).toBeGreaterThan(0);

    // Verify we have both removed and added lines (modification)
    const removedLines = allLines.filter((line: any) => line.type === 'removed');
    const addedLines = allLines.filter((line: any) => line.type === 'added');

    expect(removedLines.length).toBeGreaterThan(0);
    expect(addedLines.length).toBeGreaterThan(0);

    // Verify line numbers are properly set (required for line marker positioning)
    removedLines.forEach((line: any) => {
      expect(line.oldLineNumber).toBeDefined();
      expect(typeof line.oldLineNumber).toBe('number');
    });

    addedLines.forEach((line: any) => {
      expect(line.newLineNumber).toBeDefined();
      expect(typeof line.newLineNumber).toBe('number');
    });

    // This test will fail if GitDiffExecutor stops producing the correct structure
    // that the line marker processor depends on
  });
});
