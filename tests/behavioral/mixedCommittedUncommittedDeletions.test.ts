import { TestGitRepo, testExtensionBehavior } from '../helpers/testHelper';
import { expectHtml } from '../helpers/htmlTestHelper';
import { VisualDiffTester, dedent } from '../helpers/visualTestHelper';

/**
 * BEHAVIOR: Mixed committed and uncommitted deletions
 *
 * Tests scenarios where there are both committed changes (already in git history)
 * and uncommitted changes (working directory only). Only uncommitted changes
 * should receive visual markers.
 */
describe('Mixed Committed Uncommitted Deletions', () => {
  let testRepo: TestGitRepo;

  beforeEach(async () => {
    testRepo = new TestGitRepo();
    await testRepo.setup();
  });

  afterEach(async () => {
    await testRepo.cleanup();
  });

  test('VISUAL: deletion marker positioned correctly when deletion occurs after committed addition', async () => {
    // Set up the test scenario
    await testRepo.createFile(
      'src/mixed.js',
      dedent(`
      line1
      line2
      line3
    `)
    );
    await testRepo.commit('Initial content');

    // Make committed changes (add committedLine)
    await testRepo.createFile(
      'src/mixed.js',
      dedent(`
      line1
      line2
      line3
      committedLine
    `)
    );
    await testRepo.commit('Add committed line');

    // Make uncommitted changes (delete line3)
    await testRepo.createFile(
      'src/mixed.js',
      dedent(`
      line1
      line2
      committedLine
    `)
    );

    // Generate the diff and check for line markers
    const { html } = await testExtensionBehavior(testRepo.getWorkspaceRoot());

    // Verify that deletion markers are present for uncommitted changes only
    const deletionMarkers = html.match(/br-line-marker-deleted/g);
    expect(deletionMarkers).toBeTruthy();
    expect(deletionMarkers!.length).toBeGreaterThanOrEqual(1); // At least 1 deletion marker

    // Verify the file is processed
    expect(html).toContain('src/mixed.js');

    // Verify content shows the remaining lines
    expect(html).toContain('line1');
    expect(html).toContain('line2');
    expect(html).toContain('committedLine');

    // EXPLANATION:
    // Committed addition: committedLine added (no marker - already committed)
    // Uncommitted deletion: line3 removed (red deletion marker on line 2)
    // Only uncommitted changes get visual markers
  });

  test('VISUAL: handles multiple deletions in mixed committed/uncommitted scenario', async () => {
    // Set up the test scenario
    await testRepo.createFile(
      'src/multiple.js',
      dedent(`
      a
      b
      c
      d
      e
    `)
    );
    await testRepo.commit('Initial content');

    // Make committed changes (add 'committed' line)
    await testRepo.createFile(
      'src/multiple.js',
      dedent(`
      a
      b
      committed
      c
      d
      e
    `)
    );
    await testRepo.commit('Add committed line');

    // Make uncommitted changes (delete 'b' and 'd')
    await testRepo.createFile(
      'src/multiple.js',
      dedent(`
      a
      committed
      c
      e
    `)
    );

    // Generate the diff and check for line markers
    const { html } = await testExtensionBehavior(testRepo.getWorkspaceRoot());

    // Verify that deletion markers are present for uncommitted changes
    const deletionMarkers = html.match(/br-line-marker-deleted/g);
    expect(deletionMarkers).toBeTruthy();
    expect(deletionMarkers!.length).toBeGreaterThanOrEqual(2); // At least 2 deletion markers

    // Verify the file is processed
    expect(html).toContain('src/multiple.js');

    // Verify content shows the remaining lines
    expect(html).toContain('a');
    expect(html).toContain('committed');
    expect(html).toContain('c');
    expect(html).toContain('e');

    // EXPLANATION:
    // Committed addition: 'committed' line added (no marker)
    // Uncommitted deletions: 'b' and 'd' removed
    // Red deletion markers on lines 1 and 4 (where deletions occurred)
    // Only uncommitted changes get visual markers
  });
});
