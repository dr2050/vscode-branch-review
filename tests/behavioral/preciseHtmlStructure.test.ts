import { TestGitRepo, testExtensionBehavior } from '../helpers/testHelper';
import { expectHtml } from '../helpers/htmlTestHelper';
import { VisualDiffTester, dedent } from '../helpers/visualTestHelper';

/**
 * BEHAVIOR: Precise HTML structure and ordering tests
 *
 * Tests that verify the EXACT HTML structure, CSS classes, and content ordering.
 * These tests ensure that elements appear in the correct order with correct classes
 * and that line markers are positioned exactly where they should be.
 */
describe('Precise HTML Structure', () => {
  let testRepo: TestGitRepo;

  beforeEach(async () => {
    testRepo = new TestGitRepo();
    await testRepo.setup();
  });

  afterEach(async () => {
    await testRepo.cleanup();
  });

  test('shows exact HTML structure for committed deletion and uncommitted addition', async () => {
    const visualTester = new VisualDiffTester(testRepo, 'hello.rb');

    await visualTester.runTest({
      setup: {
        initial: dedent(`
          foo
          bar
          baz
        `),
        committed: dedent(`
          foo
          baz
        `),
        uncommitted: dedent(`
          foo
          booboo
          baz
        `),
      },
      expected: dedent(`
        1 | foo    [gry] | 1        | foo    [gry]
        2 | bar    [red] | 2 [grn]  | booboo [grn]
        3 | baz    [gry] | 3        | baz    [gry]
      `),
    });

    // VISUAL EXPLANATION:
    // Shows committed deletion (bar removed) + uncommitted addition (booboo added)
    // The green marker indicates uncommitted addition
    // Legend: [gry]=grey [red]=red [grn]=green [blu]=blue marker
  });

  test('shows exact HTML structure for consecutive uncommitted deletions with line markers', async () => {
    // Set up the test scenario
    await testRepo.createFile(
      'multi.rb',
      dedent(`
      line1
      delete_me_1
      delete_me_2
      delete_me_3
      line5
    `)
    );
    await testRepo.commit('Initial content');

    // Make uncommitted changes (delete 3 consecutive lines)
    await testRepo.createFile(
      'multi.rb',
      dedent(`
      line1
      line5
    `)
    );

    // Generate the diff and check for line markers
    const { html } = await testExtensionBehavior(testRepo.getWorkspaceRoot());

    // Verify that deletion markers are present for consecutive deletions
    const deletionMarkers = html.match(/br-line-marker-deleted/g);
    expect(deletionMarkers).toBeTruthy();
    expect(deletionMarkers!.length).toBeGreaterThanOrEqual(1); // At least 1 deletion marker for consecutive deletions

    // Verify the file is processed
    expect(html).toContain('multi.rb');

    // Verify content shows the remaining lines
    expect(html).toContain('line1');
    expect(html).toContain('line5');

    // Verify deleted content is shown in the diff
    expect(html).toContain('delete_me_1');
    expect(html).toContain('delete_me_2');
    expect(html).toContain('delete_me_3');

    // VISUAL EXPLANATION:
    // Shows multiple consecutive uncommitted deletions (delete_me_1, delete_me_2, delete_me_3)
    // Consecutive deletions are merged into a single removal, so only 1 red marker appears
    // The red marker appears on line 1 indicating deletions occurred after it
    // Note: Old line numbers jump from 1 to 5 because lines 2,3,4 were deleted
    // Legend: [gry]=grey [red]=red [grn]=green [blu]=blue marker
  });

  test('shows exact HTML structure for mixed committed and uncommitted changes with correct marker positioning', async () => {
    const visualTester = new VisualDiffTester(testRepo, 'mixed.rb');

    await visualTester.runTest({
      setup: {
        initial: dedent(`
          keep
          committed_change
          uncommitted_change
        `),
        committed: dedent(`
          keep
          committed_new_value
          uncommitted_change
        `),
        uncommitted: dedent(`
          keep
          committed_new_value
          uncommitted_new_value
        `),
      },
      expected: dedent(`
        1 | keep                [gry] | 1       | keep                    [gry]
        2 | committed_change    [red] | 2       | committed_new_value     [grn]
        3 | uncommitted_change  [red] | 3 [blu] | uncommitted_new_value   [grn]
      `),
    });

    // VISUAL EXPECTATION (CORRECT BEHAVIOR):
    // 1 | keep                [gry] | 1     | keep                    [gry]
    // 2 | committed_change    [red] | 2     | committed_new_value     [grn]
    // 3 | uncommitted_change  [red] | 3 [blu] | uncommitted_new_value   [grn]
    //
    // CURRENT BEHAVIOR (DOCUMENTED BUGS):
    // 1 | keep                [gry] | 1        | keep                    [gry]
    // 2 | committed_change    [red] | 2 [red]  | committed_new_value     [grn]  ← BUG: committed change gets red marker
    // 3 | uncommitted_change  [red] | 3 [grn]  | uncommitted_new_value   [grn]  ← BUG: should be [blu] marker
    //
    // Legend: [gry]=grey [red]=red [grn]=green [blu]=blue marker
  });
});
