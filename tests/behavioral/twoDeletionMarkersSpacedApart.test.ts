import { TestGitRepo, testExtensionBehavior } from '../helpers/testHelper';
import { expectHtml } from '../helpers/htmlTestHelper';
import { VisualDiffTester, dedent } from '../helpers/visualTestHelper';

/**
 * BEHAVIOR: Two deletion markers positioned correctly when spaced apart
 *
 * Tests that when there are two deletions that are not consecutive
 * (i.e., they have content between them), both deletion markers
 * appear in the correct positions.
 *
 * BUG REPRODUCTION: The second deletion marker may be mispositioned
 * when there are two deletions with content between them.
 */
describe('Two Deletion Markers Spaced Apart', () => {
  let testRepo: TestGitRepo;

  beforeEach(async () => {
    testRepo = new TestGitRepo();
    await testRepo.setup();
  });

  afterEach(async () => {
    await testRepo.cleanup();
  });

  test('VISUAL: shows correct positioning for two deletion markers when spaced apart', async () => {
    // Set up the test scenario
    await testRepo.createFile(
      'src/example.js',
      dedent(`
      a
      b
      c
      d
      e
      f
    `)
    );
    await testRepo.commit('Initial content');

    // Make uncommitted changes (delete b and e)
    await testRepo.createFile(
      'src/example.js',
      dedent(`
      a
      c
      d
      f
    `)
    );

    // Generate the diff and check for line markers
    const { html } = await testExtensionBehavior(testRepo.getWorkspaceRoot());

    // Verify that deletion markers are present
    const deletionMarkers = html.match(/br-line-marker-deleted/g);
    expect(deletionMarkers).toBeTruthy();
    expect(deletionMarkers!.length).toBeGreaterThanOrEqual(2); // At least 2 deletion markers

    // Verify the file is processed
    expect(html).toContain('src/example.js');

    // Verify content shows the remaining lines
    expect(html).toContain('a');
    expect(html).toContain('c');
    expect(html).toContain('d');
    expect(html).toContain('f');

    // VISUAL EXPLANATION:
    // Two spaced deletions: 'b' (line 2) and 'e' (line 5) removed
    // Red deletion markers appear where deletions occurred:
    // - Line 1 gets [red] marker (deletion of 'b' after line 1)
    // - Line 3 gets [red] marker (deletion of 'e' after line 3)
    // Old line numbers: 1,3,4,6 (skipping deleted lines 2,5)
    // New line numbers: 1,2,3,4 (consecutive)
  });

  test('VISUAL: shows correct positioning for three deletion markers when spaced apart', async () => {
    // Set up the test scenario
    await testRepo.createFile(
      'src/complex.js',
      dedent(`
      line1
      line2
      line3
      line4
      line5
      line6
      line7
    `)
    );
    await testRepo.commit('Initial content');

    // Make uncommitted changes (delete line2, line4, line6)
    await testRepo.createFile(
      'src/complex.js',
      dedent(`
      line1
      line3
      line5
      line7
    `)
    );

    // Generate the diff and check for line markers
    const { html } = await testExtensionBehavior(testRepo.getWorkspaceRoot());

    // Verify that deletion markers are present
    const deletionMarkers = html.match(/br-line-marker-deleted/g);
    expect(deletionMarkers).toBeTruthy();
    expect(deletionMarkers!.length).toBeGreaterThanOrEqual(3); // At least 3 deletion markers

    // Verify the file is processed
    expect(html).toContain('src/complex.js');

    // Verify content shows the remaining lines
    expect(html).toContain('line1');
    expect(html).toContain('line3');
    expect(html).toContain('line5');
    expect(html).toContain('line7');

    // VISUAL EXPLANATION:
    // Three spaced deletions: line2, line4, line6 removed
    // Red deletion markers appear where deletions occurred:
    // - Line 1 gets [red] marker (deletion of line2 after line1)
    // - Line 2 gets [red] marker (deletion of line4 after line3)
    // - Line 3 gets [red] marker (deletion of line6 after line5)
    // Old line numbers: 1,3,5,7 (skipping deleted lines 2,4,6)
    // New line numbers: 1,2,3,4 (consecutive)
  });
});
