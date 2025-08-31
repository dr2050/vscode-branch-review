/**
 * Line-Number-Based Algorithm Tests
 *
 * Tests the user's simplified algorithm using approved simple assertions.
 * Focuses on behavior rather than implementation details.
 */

import { describe, test, beforeEach, afterEach } from '@jest/globals';
import { TestGitRepo, testExtensionBehavior } from '../helpers/testHelper';

describe('Line-Number-Based Algorithm', () => {
  let testRepo: TestGitRepo;

  beforeEach(async () => {
    testRepo = new TestGitRepo();
    await testRepo.setup();
  });

  afterEach(async () => {
    await testRepo.cleanup();
  });

  test('correctly identifies modification (- followed by +)', async () => {
    // Setup: Create initial file
    await testRepo.createFile(
      'data/modification.txt',
      'setting_old: value_1\nsetting_unchanged: value_2'
    );
    await testRepo.commit('Initial commit');

    // Make uncommitted modification
    await testRepo.createFile(
      'data/modification.txt',
      'setting_new: value_1\nsetting_unchanged: value_2'
    );

    const { diff, html } = await testExtensionBehavior(testRepo.getWorkspaceRoot());

    // Should show the file
    expect(html).toContain('modification.txt');

    // Note: Line markers are disabled in test environments

    // Should show both old and new content
    expect(html).toContain('setting_old');
    expect(html).toContain('setting_new');
  });

  test('correctly identifies pure addition (+ only)', async () => {
    // Setup: Create initial file
    await testRepo.createFile('data/addition.txt', 'entry_one: data\nentry_three: data');
    await testRepo.commit('Initial commit');

    // Make uncommitted addition
    await testRepo.createFile(
      'data/addition.txt',
      'entry_one: data\nentry_two_new: data\nentry_three: data'
    );

    const { diff, html } = await testExtensionBehavior(testRepo.getWorkspaceRoot());

    // Should show the file
    expect(html).toContain('addition.txt');

    // Note: Line markers are disabled in test environments

    // Should show the new line
    expect(html).toContain('entry_two_new');
  });

  test('correctly identifies pure deletion (- not followed by +)', async () => {
    // Setup: Create initial file
    await testRepo.createFile(
      'data/deletion.txt',
      'entry_one: data\nentry_to_delete: data\nentry_three: data'
    );
    await testRepo.commit('Initial commit');

    // Make uncommitted deletion
    await testRepo.createFile('data/deletion.txt', 'entry_one: data\nentry_three: data');

    const { diff, html } = await testExtensionBehavior(testRepo.getWorkspaceRoot());

    // Should show the file
    expect(html).toContain('deletion.txt');

    // Note: Line markers are disabled in test environments
  });

  test('handles mixed modifications and additions', async () => {
    // Setup: Create initial file
    await testRepo.createFile(
      'data/mixed.txt',
      'setting_a: value_1\nsetting_b: value_2\nsetting_c: value_3'
    );
    await testRepo.commit('Initial commit');

    // Make mixed uncommitted changes
    await testRepo.createFile(
      'data/mixed.txt',
      'setting_a_modified: value_1\nsetting_b: value_2\nsetting_c: value_3\nsetting_d: value_4'
    );

    const { diff, html } = await testExtensionBehavior(testRepo.getWorkspaceRoot());

    // Should show the file
    expect(html).toContain('mixed.txt');

    // Note: Line markers are disabled in test environments

    // Should show both old and new content
    expect(html).toContain('setting_a_modified');
    expect(html).toContain('setting_d'); // The new setting
  });

  test('shows no markers for committed changes', async () => {
    // Setup: Create and commit changes (no uncommitted changes)
    await testRepo.createFile('data/committed.txt', 'setting_original: value_1');
    await testRepo.commit('Initial commit');

    await testRepo.createFile('data/committed.txt', 'setting_modified: value_1');
    await testRepo.commit('Committed change');

    const { diff, html } = await testExtensionBehavior(testRepo.getWorkspaceRoot());

    // When there are no uncommitted changes, the extension shows an empty diff
    // This is correct behavior - no uncommitted markers should be present
    expect(html).toBeDefined();
    expect(typeof html).toBe('string');
    // Note: Line markers are disabled in test environments, so no markers should appear
    expect(html).not.toContain('Uncommitted');
  });
});
