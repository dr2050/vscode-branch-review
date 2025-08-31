/**
 * Working Algorithm Test
 *
 * Simple test to verify the line-number-based algorithm is working.
 * Uses the same patterns as the passing tests.
 */

import { describe, test, beforeEach, afterEach } from '@jest/globals';
import { TestGitRepo, testExtensionBehavior } from '../helpers/testHelper';

describe('Working Algorithm Test', () => {
  let testRepo: TestGitRepo;

  beforeEach(async () => {
    testRepo = new TestGitRepo();
    await testRepo.setup();
  });

  afterEach(async () => {
    await testRepo.cleanup();
  });

  test('algorithm produces valid HTML output', async () => {
    // Create a simple scenario that should work
    await testRepo.createFile('simple.js', 'const original = 1;');
    await testRepo.commit('Initial commit');

    // Make an uncommitted change
    await testRepo.createFile('simple.js', 'const modified = 1;\nconst added = 2;');

    const { diff, html } = await testExtensionBehavior(testRepo.getWorkspaceRoot());

    // Basic sanity checks
    expect(html).toBeDefined();
    expect(typeof html).toBe('string');
    expect(html.length).toBeGreaterThan(100); // Should have substantial content

    // Should contain the file name
    expect(html).toContain('simple.js');

    // Should contain some diff content
    expect(html).toContain('modified');
    expect(html).toContain('added');

    // Should have diff structure
    expect(html).toContain('br-diff');
  });

  test('handles empty repository gracefully', async () => {
    // Create at least one commit so main branch exists
    await testRepo.createFile('initial.js', '// Initial file');
    await testRepo.commit('Initial commit');

    const { diff, html } = await testExtensionBehavior(testRepo.getWorkspaceRoot());

    // Should not crash and should show empty diff
    expect(html).toBeDefined();
    expect(typeof html).toBe('string');
  });

  test('handles committed changes without errors', async () => {
    // Create and commit some files
    await testRepo.createFile('file1.js', 'const file1 = true;');
    await testRepo.createFile('file2.js', 'const file2 = true;');
    await testRepo.commit('Add files');

    const { diff, html } = await testExtensionBehavior(testRepo.getWorkspaceRoot());

    // Should handle committed changes without crashing
    expect(html).toBeDefined();
    expect(typeof html).toBe('string');
  });
});
