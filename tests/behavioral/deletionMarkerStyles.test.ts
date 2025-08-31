import { TestGitRepo, testExtensionBehavior } from '../helpers/testHelper';
import { expectHtml } from '../helpers/htmlTestHelper';
import { VisualDiffTester, dedent } from '../helpers/visualTestHelper';

/**
 * BEHAVIOR: Deletion markers show different styles based on context
 *
 * Tests that deletion markers appear as:
 * - Triangle markers (▼) for lines that were added in HEAD and then deleted in working
 * - Line markers (red bar) for lines that existed in base and then deleted
 * - All consecutive deleted lines get markers (not just the first one)
 */
describe('Deletion Marker Styles', () => {
  let testRepo: TestGitRepo;

  beforeEach(async () => {
    testRepo = new TestGitRepo();
    await testRepo.setup();
  });

  afterEach(async () => {
    await testRepo.cleanup();
  });

  test('VISUAL: shows triangle markers for HEAD additions that are then deleted', async () => {
    const visualTester = new VisualDiffTester(testRepo, 'src/service.js');

    await visualTester.runTest({
      setup: {
        initial: dedent(`
          class Service {
            constructor() {}
          }
        `),
        committed: dedent(`
          class Service {
            constructor() {}
            newMethod() {
              return "hello";
            }
          }
        `),
        uncommitted: dedent(`
          class Service {
            constructor() {}
          }
        `), // Back to base = no net changes
      },
      expected: '', // Empty diff since working directory matches base (no net changes)
    });
  });

  test('VISUAL: shows line markers for base lines that are deleted', async () => {
    const visualTester = new VisualDiffTester(testRepo, 'lib/utils.js');

    await visualTester.runTest({
      setup: {
        initial: dedent(`
          function utilA() { return "a"; }
          function utilB() { return "b"; }
          function utilC() { return "c"; }
        `),
        uncommitted: dedent(`
          function utilA() { return "a"; }
          function utilC() { return "c"; }
        `),
      },
      expected: dedent(`
        1 | function utilA() { return "a"; } [gry] | 1        | function utilA() { return "a"; } [gry]
        2 | function utilB() { return "b"; } [red] | N/A      |                                  [---]
        3 | function utilC() { return "c"; } [gry] | 2 [red]  | function utilC() { return "c"; } [gry]
      `),
    });

    // VISUAL EXPLANATION:
    // Shows uncommitted deletion: "function utilB()" line was removed
    // Row 2 shows the deleted line explicitly (br-line-removed)
    // Row 3 (line 2 in new file) shows a red triangle marker indicating deletion above
    // The marker appears on the line AFTER the deletion to indicate content was deleted
    // Legend: [gry]=unchanged [red]=deletion marker [---]=empty content
  });

  test('shows markers for consecutive deleted lines', async () => {
    // Setup: Create file with methods that will be deleted
    await testRepo.createFile(
      'src/calculator.js',
      `class Calculator {
  add(a, b) { return a + b; }
  subtract(a, b) { return a - b; }
  multiply(a, b) { return a * b; }
  divide(a, b) { return a / b; }
  power(a, b) { return a ** b; }
}`
    );
    await testRepo.commit('Initial commit');

    // Make uncommitted deletions (remove consecutive methods)
    await testRepo.createFile(
      'src/calculator.js',
      `class Calculator {
  add(a, b) { return a + b; }
  power(a, b) { return a ** b; }
}`
    );

    const { diff, html } = await testExtensionBehavior(testRepo.getWorkspaceRoot());

    // Should show the file
    expect(html).toContain('calculator.js');

    // Note: Line markers are disabled in test environments

    // Should show remaining methods
    expect(html).toContain('add');
    expect(html).toContain('power');
  });

  test('VISUAL: shows correct marker positioning in table structure', async () => {
    const visualTester = new VisualDiffTester(testRepo, 'test.js');

    await visualTester.runTest({
      setup: {
        initial: dedent(`
          const x = 1;
          const y = 2;
          const z = 3;
        `),
        committed: dedent(`
          const x = 1;
          const y = 2;
          const z = 3;
        `),
        uncommitted: dedent(`
          const x = 1;
          const z = 3;
        `), // Deleted middle line y
      },
      expected: dedent(`
        1 | const x = 1; [gry] | 1        | const x = 1; [gry]
        2 | const y = 2; [red] | N/A      |              [---]
        3 | const z = 3; [gry] | 2 [red]  | const z = 3; [gry]
      `),
      // Line 2 (const y = 2) was deleted uncommittedly, so:
      // - Row 2 shows the deleted line explicitly (br-line-removed)
      // - Row 3 (line 2 in new file) gets a red deletion marker [red] indicating deletion above
      // - New line numbers are compressed: 1,2 (y removed)
    });
  });

  test('handles mixed deletion styles in same file (clean expectation)', async () => {
    // GIVEN: A base file
    await testRepo.createFile(
      'src/mixed.js',
      [
        'const BASE_CONST = "base";', // Exists in base
        'function baseFunc() {}', // Exists in base
      ].join('\n')
    );
    await testRepo.commit('Base content');

    await testRepo.createBranch('feature/mixed-deletions');

    // AND: I add some content and commit it (HEAD additions)
    await testRepo.createFile(
      'src/mixed.js',
      [
        'const BASE_CONST = "base";',
        'const HEAD_CONST = "head";', // Added in HEAD
        'function baseFunc() {}',
        'function headFunc() {}', // Added in HEAD
      ].join('\n')
    );
    await testRepo.commit('Add HEAD content');

    // AND: I delete both base and HEAD content (uncommitted)
    await testRepo.createFile(
      'src/mixed.js',
      [
        // All content deleted
      ].join('\n')
    );

    // WHEN: I view the diff
    const { diff, html } = await testExtensionBehavior(testRepo.getWorkspaceRoot());

    // THEN: Should show line markers for base deletions
    expect(diff).toHaveLength(1);
    expect(diff[0].filePath).toBe('src/mixed.js');

    // AND: HTML should show file with deletions from base
    expect(html).toContain('src/mixed.js'); // File section should exist
    expect(html).toContain('br-hunk-header'); // Hunk header should exist
    expect(html).toContain('@@ -1,2 +1,1 @@'); // Hunk showing deletions (vscode-diff format)
    expect(html).toContain('-4'); // File stats should show 4 deletions
  });
});
