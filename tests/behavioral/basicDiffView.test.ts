import { TestGitRepo, testExtensionBehavior } from '../helpers/testHelper';
import { expectHtml } from '../helpers/htmlTestHelper';
import { VisualDiffTester, dedent } from '../helpers/visualTestHelper';
import * as fs from 'fs/promises';
import * as path from 'path';

/**
 * BEHAVIOR: Basic diff view functionality
 *
 * Tests the core functionality of showing file changes between branches
 */
describe('Basic Diff View', () => {
  let testRepo: TestGitRepo;

  beforeEach(async () => {
    testRepo = new TestGitRepo();
    await testRepo.setup();
  });

  afterEach(async () => {
    await testRepo.cleanup();
  });

  test('VISUAL: shows correct file names and content for single file modification', async () => {
    const visualTester = new VisualDiffTester(testRepo, 'hello.txt');

    await visualTester.runTest({
      setup: {
        initial: dedent(`
          entry_alpha
          entry_beta
          entry_gamma
        `),
        committed: dedent(`
          entry_alpha
          entry_modified
          entry_gamma
        `),
      },
      expected: dedent(`
        1 | entry_alpha    [gry] | 1 | entry_alpha    [gry]
        2 | entry_beta     [red] | 2 | entry_modified [grn]
        3 | entry_gamma    [gry] | 3 | entry_gamma    [gry]
      `),
    });

    // VISUAL EXPLANATION:
    // Shows a committed modification: "entry_beta" → "entry_modified"
    // Line 2 shows red (old) → green (new) indicating a committed change
    // No markers because this is committed, not uncommitted
    // Legend: [gry]=unchanged [red]=old content [grn]=new content
  });

  test('shows multiple file changes correctly', async () => {
    // GIVEN: Multiple files
    await testRepo.createFile('config/user.txt', 'type: user_config');
    await testRepo.createFile('config/post.txt', 'type: post_config');
    await testRepo.commit('Initial configs');

    await testRepo.createBranch('feature/add-settings');

    // AND: I modify both files
    await testRepo.createFile('config/user.txt', 'type: user_config\nget_name: enabled');
    await testRepo.createFile('config/post.txt', 'type: post_config\nget_title: enabled');
    await testRepo.commit('Add settings to both configs');

    // WHEN: I view the diff
    const { diff, html } = await testExtensionBehavior(testRepo.getWorkspaceRoot());

    // THEN: Both files should be shown
    expect(diff).toHaveLength(2);
    const filePaths = diff.map((d: any) => d.filePath).sort();
    expect(filePaths).toEqual(['config/post.txt', 'config/user.txt']);

    // AND: HTML should contain both file names and their content
    expect(html).toContain('config/user.txt');
    expect(html).toContain('config/post.txt');
    expect(html).toContain('get_name');
    expect(html).toContain('get_title');
  });

  test('handles file additions correctly', async () => {
    // GIVEN: Initial repo
    await testRepo.createFile('README.txt', 'Project Documentation');
    await testRepo.commit('Initial commit');

    await testRepo.createBranch('feature/add-config');

    // AND: I add a new file
    await testRepo.createFile('config.txt', 'version: 1.0.0\nmode: production');
    await testRepo.commit('Add configuration file');

    // WHEN: I view the diff
    const { diff, html } = await testExtensionBehavior(testRepo.getWorkspaceRoot());

    // THEN: The new file should be shown as added
    expect(diff).toHaveLength(1);
    expect(diff[0].filePath).toBe('config.txt');
    expect(diff[0].status).toBe('added');

    // AND: HTML should show the file and its content
    expect(html).toContain('config.txt');
    expect(html).toContain('version');
    expect(html).toContain('1.0.0');
  });

  test('VISUAL: shows line deletions with N/A in new column', async () => {
    const visualTester = new VisualDiffTester(testRepo, 'test.txt');

    await visualTester.runTest({
      setup: {
        initial: dedent(`
          entry_alpha
          entry_beta
          entry_gamma
        `),
        committed: dedent(`
          entry_alpha
          entry_gamma
        `),
      },
      expected: dedent(`
        1 | entry_alpha [gry] | 1   | entry_alpha [gry]
        2 | entry_beta  [red] | N/A |             [---]
        3 | entry_gamma [gry] | 2   | entry_gamma [gry]
      `),
    });

    // VISUAL EXPLANATION:
    // Shows a committed deletion: "entry_beta" line was removed
    // Line 2 shows "entry_beta" in old content, N/A in new line number (no corresponding new line)
    // [---] represents empty/hidden content in new column
    // This demonstrates N/A usage for pure deletions
    // Legend: [gry]=unchanged [red]=deleted content [---]=empty content
  });

  test('handles file deletions correctly', async () => {
    // GIVEN: Files that will be deleted
    await testRepo.createFile('config/deprecated.txt', 'old_setting: enabled');
    await testRepo.createFile('config/main.txt', 'main_setting: enabled');
    await testRepo.commit('Initial files');

    await testRepo.createBranch('feature/cleanup');

    // AND: I delete one file but keep the other
    await fs.unlink(path.join(testRepo.getWorkspaceRoot(), 'config/deprecated.txt'));
    await testRepo.commit('Remove deprecated file');

    // WHEN: I view the diff
    const { diff, html } = await testExtensionBehavior(testRepo.getWorkspaceRoot());

    // THEN: The deleted file should be shown
    expect(diff).toHaveLength(1);
    expect(diff[0].filePath).toBe('config/deprecated.txt');
    expect(diff[0].status).toBe('deleted');

    // AND: HTML should show the deleted file and content
    expect(html).toContain('config/deprecated.txt');
    expect(html).toContain('old_setting');
  });

  test('shows empty diff when no changes exist', async () => {
    // GIVEN: A repo with content
    await testRepo.createFile('config/app.txt', 'output_message: "hello"');
    await testRepo.commit('Initial commit');

    // AND: I create a branch but make no changes
    await testRepo.createBranch('feature/no-changes');

    // WHEN: I view the diff
    const { diff, html } = await testExtensionBehavior(testRepo.getWorkspaceRoot());

    // THEN: No files should be in the diff
    expect(diff).toHaveLength(0);

    // AND: HTML should handle empty state gracefully
    expect(html).toBeDefined();
    expect(html.length).toBeGreaterThan(0);
  });
});
