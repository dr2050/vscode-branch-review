import { TestGitRepo, testExtensionBehavior } from '../helpers/testHelper';
import { VisualDiffTester, dedent } from '../helpers/visualTestHelper';

/**
 * BEHAVIOR: Common Ancestor Algorithm
 *
 * Tests that the extension correctly uses git merge-base to find the common ancestor
 * and only shows changes from the branch, not unrelated changes from the base branch
 * that occurred after branching (like GitHub pull requests).
 */
describe('Common Ancestor Algorithm', () => {
  let testRepo: TestGitRepo;

  beforeEach(async () => {
    testRepo = new TestGitRepo();
    await testRepo.setup();
  });

  afterEach(async () => {
    await testRepo.cleanup();
  });

  test('CRITICAL: only shows branch changes, not unrelated main branch changes', async () => {
    // SCENARIO: The exact scenario you described
    // 1. branch_a branches from main
    // 2. Add commit to branch_a
    // 3. Add separate commit to main
    // EXPECTED: Should only show branch_a changes, not the main commit

    // Step 1: Create initial state on main
    await testRepo.createFile(
      'shared.txt',
      dedent(`
      output_message: "initial state"
      shared_setting: "original"
    `)
    );
    await testRepo.commit('Initial commit on main');

    // Step 2: Create feature branch (branch_a)
    await testRepo.createBranch('feature-branch');
    await testRepo.switchToBranch('feature-branch');

    // Step 3: Add commit to feature branch
    await testRepo.createFile(
      'shared.txt',
      dedent(`
      output_message: "initial state"
      shared_setting: "modified by feature"
      feature_addition: "new feature"
    `)
    );
    await testRepo.commit('Feature branch changes');

    // Step 4: Switch back to main and add unrelated commit
    await testRepo.switchToBranch('main');
    await testRepo.createFile(
      'shared.txt',
      dedent(`
      output_message: "updated on main"
      shared_setting: "original"
      main_addition: "unrelated main change"
    `)
    );
    await testRepo.commit('Unrelated main branch changes');

    // Step 5: Switch back to feature branch for comparison
    await testRepo.switchToBranch('feature-branch');

    // Step 6: Test the diff - should only show feature branch changes
    const { diff, html } = await testExtensionBehavior(testRepo.getWorkspaceRoot(), 'main');

    // CRITICAL ASSERTIONS: Should NOT show main branch changes
    expect(html).not.toContain('updated on main');
    expect(html).not.toContain('unrelated main change');
    expect(html).not.toContain('main_addition');

    // CRITICAL ASSERTIONS: Should show feature branch changes
    expect(html).toContain('modified by feature');
    expect(html).toContain('feature_addition');
    expect(html).toContain('new feature');

    // Should show the diff from common ancestor (initial state) to feature branch
    expect(html).toContain('shared.txt');
  });

  test('VISUAL: common ancestor vs direct branch comparison', async () => {
    // Create initial state on main
    await testRepo.createFile(
      'example.txt',
      dedent(`
      entry_one
      entry_two
      entry_three
    `)
    );
    await testRepo.commit('Initial commit');

    // Create a feature branch and make changes there
    await testRepo.createBranch('feature-branch');
    await testRepo.switchToBranch('feature-branch');

    // Make changes on the feature branch
    await testRepo.createFile(
      'example.txt',
      dedent(`
      entry_one
      modified_by_branch
      entry_three
      added_by_branch
    `)
    );
    await testRepo.commit('Branch changes');

    // Now compare feature-branch against main
    const { diff, html } = await testExtensionBehavior(testRepo.getWorkspaceRoot(), 'main');

    // Verify the diff shows the correct changes
    expect(diff.length).toBeGreaterThan(0);
    expect(html).toContain('example.txt');
    expect(html).toContain('modified_by_branch');
    expect(html).toContain('added_by_branch');

    // VISUAL EXPLANATION:
    // This shows what the diff should look like when comparing against common ancestor
    // - Only shows changes made by the current branch
    // - Does not include unrelated changes from main branch
    // Legend: [gry]=unchanged [red]=removed by branch [grn]=added by branch
  });

  test('handles merge-base edge cases gracefully', async () => {
    // Test edge case: when branches have no common history
    await testRepo.createFile('file1.txt', 'setting_a: value_1');
    await testRepo.commit('Initial commit');

    // Create orphan branch (no common history)
    await testRepo.createOrphanBranch('orphan-branch');
    await testRepo.createFile('file2.txt', 'setting_b: value_2');
    await testRepo.commit('Orphan commit');

    // This should handle the case gracefully (might throw error, which is acceptable)
    try {
      const { diff, html } = await testExtensionBehavior(testRepo.getWorkspaceRoot(), 'main');
      // If it succeeds, that's fine too
      expect(html).toBeDefined();
    } catch (error: any) {
      // If it fails with a meaningful error about common ancestor, that's expected
      expect(error.message).toMatch(/common ancestor|merge-base/i);
    }
  });

  test('EDGE CASE: main -> branch1 -> branch2 scenario', async () => {
    // Test the exact scenario you described:
    // main -> branch1 -> branch2
    // When on branch2 and selecting branch1 as base

    // Step 1: Create initial state on main
    await testRepo.createFile('test.txt', 'output_log: "main"');
    await testRepo.commit('Initial main commit');

    // Step 2: Create branch1 from main
    await testRepo.createBranch('branch1');
    await testRepo.switchToBranch('branch1');
    await testRepo.createFile('test.txt', 'output_log: "branch1"');
    await testRepo.commit('Branch1 changes');

    // Step 3: Create branch2 from branch1 (no additional commits)
    await testRepo.createBranch('branch2');
    await testRepo.switchToBranch('branch2');

    // Step 4: Add uncommitted changes on branch2
    await testRepo.createFile('test.txt', 'output_log: "branch2 uncommitted"');

    // Step 5: Test diff when selecting branch1 as base
    const { diff, html } = await testExtensionBehavior(testRepo.getWorkspaceRoot(), 'branch1');

    console.log('=== DEBUG: branch2 vs branch1 diff ===');
    console.log('Diff length:', diff.length);
    console.log('HTML contains branch2:', html.includes('branch2'));
    console.log('HTML contains uncommitted:', html.includes('uncommitted'));

    // This scenario should show uncommitted changes (diff length > 0)
    // because we have working directory changes
    expect(diff.length).toBeGreaterThan(0);
    expect(html).toContain('branch2 uncommitted');
  });

  test('EMPTY DIFF: identical branches show empty message', async () => {
    // Test true empty diff scenario

    // Step 1: Create initial state on main
    await testRepo.createFile('identical.txt', 'output_log: "same content"');
    await testRepo.commit('Initial commit');

    // Step 2: Create branch from main with no additional changes
    await testRepo.createBranch('identical-branch');
    await testRepo.switchToBranch('identical-branch');
    // No additional commits, no uncommitted changes

    // Step 3: Test diff when selecting main as base (should be empty)
    const { diff, html } = await testExtensionBehavior(testRepo.getWorkspaceRoot(), 'main');

    console.log('=== DEBUG: identical branches diff ===');
    console.log('Diff length:', diff.length);
    console.log('HTML contains empty message:', html.includes('No differences found'));

    // This should show empty diff message
    expect(diff.length).toBe(0);
    expect(html).toContain('No differences found');
    expect(html).toContain('The selected branches have no differences between them');
    expect(html).toContain('br-empty-diff');
  });

  test('common ancestor with multiple commits on both branches', async () => {
    // More complex scenario: multiple commits on both branches after common ancestor

    // Common ancestor state
    await testRepo.createFile(
      'complex.txt',
      dedent(`
      base_setting: "common ancestor"
      shared_setting: "original"
    `)
    );
    await testRepo.commit('Common ancestor commit');

    // Create feature branch and add multiple commits
    await testRepo.createBranch('feature');
    await testRepo.switchToBranch('feature');

    await testRepo.createFile(
      'complex.txt',
      dedent(`
      base_setting: "common ancestor"
      shared_setting: "feature v1"
    `)
    );
    await testRepo.commit('Feature commit 1');

    await testRepo.createFile(
      'complex.txt',
      dedent(`
      base_setting: "common ancestor"
      shared_setting: "feature v2"
      feature_only: "branch addition"
    `)
    );
    await testRepo.commit('Feature commit 2');

    // Add multiple commits to main
    await testRepo.switchToBranch('main');
    await testRepo.createFile(
      'complex.txt',
      dedent(`
      base_setting: "updated by main"
      shared_setting: "original"
      main_only: "main addition"
    `)
    );
    await testRepo.commit('Main commit 1');

    await testRepo.createFile(
      'complex.txt',
      dedent(`
      base_setting: "updated by main v2"
      shared_setting: "original"
      main_only: "main addition v2"
    `)
    );
    await testRepo.commit('Main commit 2');

    // Switch back to feature for comparison
    await testRepo.switchToBranch('feature');

    const { diff, html } = await testExtensionBehavior(testRepo.getWorkspaceRoot(), 'main');

    // Should only show feature branch changes from common ancestor
    expect(html).toContain('feature v2');
    expect(html).toContain('feature_only');
    expect(html).toContain('branch addition');

    // Should NOT show main branch changes
    expect(html).not.toContain('updated by main');
    expect(html).not.toContain('main_only');
    expect(html).not.toContain('main addition');
  });
});
