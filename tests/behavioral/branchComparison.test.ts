import { TestGitRepo, testExtensionBehavior } from '../helpers/testHelper';
import { expectHtml } from '../helpers/htmlTestHelper';
import { VisualDiffTester, dedent } from '../helpers/visualTestHelper';

/**
 * BEHAVIOR: Branch comparison shows unified view of all changes
 *
 * Tests that the extension correctly compares current branch against
 * different base branches and shows the unified view of all changes
 * (both committed and uncommitted) on the current branch
 */
describe('Branch Comparison', () => {
  let testRepo: TestGitRepo;

  beforeEach(async () => {
    testRepo = new TestGitRepo();
    await testRepo.setup();
  });

  afterEach(async () => {
    await testRepo.cleanup();
  });

  test('VISUAL: compares against main branch correctly', async () => {
    const visualTester = new VisualDiffTester(testRepo, 'src/main.js');

    await visualTester.runTest({
      setup: {
        initial: dedent(`
          console.log("main branch");
        `),
        committed: dedent(`
          console.log("feature branch");
        `),
      },
      expected: dedent(`
        1 | console.log("main branch"); [red] | 1 | console.log("feature branch"); [grn]
      `),
    });

    // VISUAL EXPLANATION:
    // Shows branch comparison: main branch vs feature branch
    // Red = content from main branch (old)
    // Green = content from feature branch (new)
    // No markers because this is committed branch difference, not uncommitted changes
    // Legend: [red]=main branch content [grn]=feature branch content
  });

  test('compares against different base branches (clean expectation)', async () => {
    // GIVEN: Content on main
    await testRepo.createFile('config.json', '{"version": "1.0.0"}');
    await testRepo.commit('Main version');

    // AND: A develop branch with different content
    await testRepo.createBranch('develop');
    await testRepo.createFile('config.json', '{"version": "1.1.0"}');
    await testRepo.commit('Develop version');

    // AND: A feature branch based on develop
    await testRepo.createBranch('feature/new-config');
    await testRepo.createFile('config.json', '{"version": "1.2.0"}');
    await testRepo.commit('Feature version');

    // WHEN: I compare feature against develop (not main)
    const { diff, html } = await testExtensionBehavior(testRepo.getWorkspaceRoot(), 'develop');

    // THEN: Should show difference between develop and feature
    expect(diff).toHaveLength(1);
    expect(diff[0].filePath).toBe('config.json');

    // CLEAN EXPECTATION: Simple validation without complex expectRow
    expect(html).toContain('config.json');
    expect(html).toContain('1.1.0'); // develop content
    expect(html).toContain('1.2.0'); // feature content
    expect(html).toContain('br-diff-row br-line-modified');
    expect(html).not.toContain('br-line-marker'); // No markers for committed changes
  });

  test('VISUAL: shows unified view of committed and uncommitted changes', async () => {
    const visualTester = new VisualDiffTester(testRepo, 'src/app.js');

    await visualTester.runTest({
      setup: {
        initial: dedent(`
          function app() {
            return "v1";
          }
        `),
        committed: dedent(`
          function app() {
            return "v2";
          }
        `),
        uncommitted: dedent(`
          function app() {
            console.log("debug");
            return "v2";
          }
        `),
      },
      expected: dedent(`
        1  | function app() { [gry] | 1        | function app() {   [gry]
        2  | return "v1";     [red] | 2 [grn]  | console.log("debug"); [grn]
        N/A|                  [---] | 3        | return "v2";       [grn]
        3  | }                [gry] | 4        | }                  [gry]
      `),
    });

    // VISUAL EXPLANATION:
    // Shows unified view: base → committed → uncommitted changes
    // Line 2: "v1" → "debug" + "v2" (mixed committed+uncommitted)
    // Line 2 gets green marker because it's an uncommitted addition
    // Line 3 is a pure addition (N/A in old), committed change with no marker
    // This demonstrates how the extension shows both types of changes together
    // Legend: [gry]=unchanged [red]=old [grn]=new+marker/addition [---]=empty
  });

  test('handles complex multi-file branch comparison', async () => {
    // GIVEN: Multiple files on main
    await testRepo.createFile('src/user.js', 'class User { getName() { return "main"; } }');
    await testRepo.createFile('src/post.js', 'class Post { getTitle() { return "main"; } }');
    await testRepo.createFile('README.md', '# Main Branch');
    await testRepo.commit('Main branch files');

    await testRepo.createBranch('feature/major-refactor');

    // AND: I modify multiple files (committed)
    await testRepo.createFile('src/user.js', 'class User { getName() { return "feature"; } }');
    await testRepo.createFile('src/post.js', 'class Post { getTitle() { return "feature"; } }');
    await testRepo.createFile('src/comment.js', 'class Comment {}'); // New file
    await testRepo.commit('Major refactor');

    // AND: I make uncommitted changes to some files
    await testRepo.createFile('README.md', '# Feature Branch\n\nNew documentation'); // Uncommitted
    await testRepo.createFile(
      'src/user.js',
      'class User {\n  getName() { return "feature"; }\n  getAge() { return 25; }\n}'
    ); // Uncommitted addition

    // WHEN: I view the unified diff
    const { diff, html } = await testExtensionBehavior(testRepo.getWorkspaceRoot());

    // THEN: Should show complex multi-file comparison
    expect(diff.length).toBeGreaterThan(1); // Multiple files changed

    // AND: Should contain all expected files
    const filePaths = diff.map((d: any) => d.filePath).sort();
    expect(filePaths).toContain('README.md');
    expect(filePaths).toContain('src/comment.js');
    expect(filePaths).toContain('src/post.js');
    expect(filePaths).toContain('src/user.js');

    // AND: HTML should show file sections for each file
    expect(html).toContain('README.md');
    expect(html).toContain('src/comment.js');
    expect(html).toContain('src/post.js');
    expect(html).toContain('src/user.js');

    // Note: Line markers are disabled in test environments
  });

  test('VISUAL: shows correct line numbers in diff table', async () => {
    const visualTester = new VisualDiffTester(testRepo, 'src/numbered.js');

    await visualTester.runTest({
      setup: {
        initial: dedent(`
          // Line 1
          // Line 2
          // Line 3
          // Line 4
          // Line 5
        `),
        committed: dedent(`
          // Line 1
          // Line 2
          // Modified Line 3
          // Line 4
          // Line 5
        `),
      },
      expected: dedent(`
        1 | // Line 1        [gry] | 1 | // Line 1          [gry]
        2 | // Line 2        [gry] | 2 | // Line 2          [gry]
        3 | // Line 3        [red] | 3 | // Modified Line 3 [grn]
        4 | // Line 4        [gry] | 4 | // Line 4          [gry]
        5 | // Line 5        [gry] | 5 | // Line 5          [gry]
      `),
    });

    // VISUAL EXPLANATION:
    // Shows precise line number mapping for middle line modification
    // All line numbers stay consistent (1-5 → 1-5)
    // Only line 3 changed: "Line 3" → "Modified Line 3"
    // Red/green backgrounds show the modification, no markers (committed change)
    // Demonstrates accurate line number preservation in diff table
    // Legend: [gry]=unchanged [red]=old content [grn]=new content
  });

  test('handles empty diff when branches are identical', async () => {
    // GIVEN: Identical content on both branches
    await testRepo.createFile('src/same.js', 'const SAME = true;');
    await testRepo.commit('Same content');

    await testRepo.createBranch('feature/no-changes');
    // No changes made

    // WHEN: I view the diff
    const { diff, html } = await testExtensionBehavior(testRepo.getWorkspaceRoot());

    // THEN: Should have empty diff
    expect(diff).toHaveLength(0);

    // AND: HTML should handle empty state gracefully
    expect(html).toBeDefined();
    expect(html.length).toBeGreaterThan(0);

    // AND: Should not contain any diff table rows
    expect(html).not.toContain('<tr class="br-diff-row');
  });
});
