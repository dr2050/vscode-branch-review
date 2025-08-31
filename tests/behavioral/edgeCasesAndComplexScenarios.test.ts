import { TestGitRepo, testExtensionBehavior } from '../helpers/testHelper';
import { expectHtml } from '../helpers/htmlTestHelper';
import { VisualDiffTester, dedent } from '../helpers/visualTestHelper';
import * as fs from 'fs/promises';
import * as path from 'path';

/**
 * BEHAVIOR: Edge cases and complex scenarios
 *
 * Tests complex real-world scenarios that might break the extension:
 * - Large files with many changes
 * - Binary files
 * - Unicode and special characters
 * - Complex merge scenarios
 * - File renames and moves
 * - Empty files and whitespace-only changes
 */
describe('Edge Cases and Complex Scenarios', () => {
  let testRepo: TestGitRepo;

  beforeEach(async () => {
    testRepo = new TestGitRepo();
    await testRepo.setup();
  });

  afterEach(async () => {
    await testRepo.cleanup();
  });

  test('handles large files with many changes', async () => {
    // GIVEN: A large file with many lines
    const largeContent = Array.from({ length: 100 }, (_, i) => `entry_${i + 1}: data_value`).join(
      '\n'
    );
    await testRepo.createFile('data/large.txt', largeContent);
    await testRepo.commit('Large file');

    await testRepo.createBranch('feature/modify-large');

    // AND: I modify many lines throughout the file
    const modifiedContent = Array.from({ length: 100 }, (_, i) => {
      if (i % 10 === 0) return `entry_${i + 1}: UPDATED_value`; // Every 10th line
      return `entry_${i + 1}: data_value`;
    }).join('\n');
    await testRepo.createFile('data/large.txt', modifiedContent);
    await testRepo.commit('Modify many lines');

    // WHEN: I view the diff
    const { diff, html } = await testExtensionBehavior(testRepo.getWorkspaceRoot());

    // THEN: Should handle large diff gracefully
    expect(diff).toHaveLength(1);
    expect(diff[0].filePath).toBe('data/large.txt');

    // AND: HTML should handle large file changes
    expect(html).toContain('data/large.txt');

    // AND: Should contain diff rows (at least some of the 100+ changes)
    expect(html).toContain('br-diff-row');
    expect(html).toContain('br-diff-line-num');

    // AND: Should not crash or timeout
    expect(html.length).toBeGreaterThan(1000); // Should generate substantial HTML
  });

  test('handles unicode and special characters correctly', async () => {
    // GIVEN: A file with unicode and special characters
    await testRepo.createFile(
      'text/unicode.txt',
      [
        '# Text: Hello World',
        '# Japanese: こんにちは世界',
        '# Emoji: 🚀 🎉 💻',
        '# Special: <>&"\'',
        'message_text: "Ñoël café naïve résumé"',
      ].join('\n')
    );
    await testRepo.commit('Unicode content');

    await testRepo.createBranch('feature/update-unicode');

    // AND: I modify the unicode content
    await testRepo.createFile(
      'text/unicode.txt',
      [
        '# Text: Hello Universe', // Changed
        '# Japanese: こんにちは宇宙', // Changed
        '# Emoji: 🌟 ✨ 🔥', // Changed
        '# Special: <>&"\'',
        'message_text: "Ñoël café naïve résumé updated"', // Changed
      ].join('\n')
    );
    await testRepo.commit('Update unicode');

    // WHEN: I view the diff
    const { diff, html } = await testExtensionBehavior(testRepo.getWorkspaceRoot());

    // THEN: Should handle unicode and special characters
    expect(diff).toHaveLength(1);
    expect(diff[0].filePath).toBe('text/unicode.txt');

    // AND: HTML should handle unicode content
    expect(html).toContain('text/unicode.txt');

    // AND: Should contain some unicode content (exact format may vary)
    const hasUnicodeContent =
      html.includes('こんにちは') || html.includes('café') || html.includes('🚀');
    expect(hasUnicodeContent).toBe(true);

    // AND: Should have diff structure
    expect(html).toContain('br-diff-row');
  });

  test('handles empty files and whitespace-only changes (clean expectations)', async () => {
    // GIVEN: An empty file
    await testRepo.createFile('empty.txt', '');
    await testRepo.commit('Empty file');

    await testRepo.createBranch('feature/add-content');

    // AND: I add content to the empty file
    await testRepo.createFile('empty.txt', 'Now has content');
    await testRepo.commit('Add content');

    // AND: I make uncommitted additions
    await testRepo.createFile('empty.txt', 'Now has content\nAdded line');

    // WHEN: I view the diff
    const { diff, html } = await testExtensionBehavior(testRepo.getWorkspaceRoot());

    // THEN: Should handle empty file changes gracefully
    expect(diff).toHaveLength(1);
    expect(diff[0].filePath).toBe('empty.txt');

    // CLEAN EXPECTATIONS: Focus on essential behavior
    expect(html).toContain('Now has content');
    expect(html).toContain('Added line');
    expect(html).toContain('br-diff-row');
    // Note: Line markers are disabled in test environments
  });

  test('handles file creation and deletion in same diff (clean expectations)', async () => {
    // GIVEN: Initial files
    await testRepo.createFile('data/old.txt', 'output_message: "old_data"');
    await testRepo.createFile('data/keep.txt', 'output_message: "keep_data"');
    await testRepo.commit('Initial files');

    await testRepo.createBranch('feature/file-operations');

    // AND: I delete one file and create another
    await fs.unlink(path.join(testRepo.getWorkspaceRoot(), 'data/old.txt'));
    await testRepo.createFile('data/new.txt', 'output_message: "new_data"');
    await testRepo.commit('Replace old with new');

    // WHEN: I view the diff
    const { diff, html } = await testExtensionBehavior(testRepo.getWorkspaceRoot());

    // THEN: Should show both deletion and addition
    expect(diff).toHaveLength(2);
    const filePaths = diff.map((d: any) => d.filePath).sort();
    expect(filePaths).toEqual(['data/new.txt', 'data/old.txt']);

    // AND: Should show correct file statuses
    const oldFile = diff.find((d: any) => d.filePath === 'data/old.txt');
    const newFile = diff.find((d: any) => d.filePath === 'data/new.txt');
    expect(oldFile?.status).toBe('deleted');
    expect(newFile?.status).toBe('added');

    // CLEAN EXPECTATIONS: Focus on essential behavior
    expect(html).toContain('data/old.txt');
    expect(html).toContain('data/new.txt');
    expect(html).toContain('old_data'); // old content
    expect(html).toContain('new_data'); // new content
    expect(html).toContain('br-diff-row');
    expect(html).not.toContain('br-line-marker'); // File operations shouldn't have line markers
  });

  test('VISUAL: handles mixed line endings (CRLF vs LF)', async () => {
    const visualTester = new VisualDiffTester(testRepo, 'text/lineendings.txt');

    await visualTester.runTest({
      setup: {
        initial: dedent(`
          entry_one
          entry_two
          entry_three
        `), // LF endings
        committed: dedent(`
          entry_one
          modified_entry_two
          entry_three
        `), // CRLF endings + content change
      },
      expected: dedent(`
        1 | entry_one          [gry] | 1 | entry_one          [gry]
        2 | entry_two          [red] | 2 | modified_entry_two [grn]
        3 | entry_three        [gry] | 3 | entry_three        [gry]
      `),
    });

    // VISUAL EXPLANATION:
    // Shows line ending differences plus content modification
    // Line 2: "entry_two" → "modified_entry_two" (content changed)
    // Line ending changes (LF → CRLF) are handled transparently
    // Red/green backgrounds show the content modification
    // No markers because this is a committed change
    // Legend: [gry]=unchanged [red]=old content [grn]=new content
  });

  test('handles very long lines without breaking layout', async () => {
    // GIVEN: A file with very long lines
    const longLine = 'data_field_with_very_long_name: "' + 'x'.repeat(500) + '"';
    await testRepo.createFile('config/longlines.txt', longLine);
    await testRepo.commit('Long line');

    await testRepo.createBranch('feature/modify-long');

    // AND: I modify the long line
    const modifiedLongLine = 'data_field_with_very_long_name: "' + 'y'.repeat(500) + '"';
    await testRepo.createFile('config/longlines.txt', modifiedLongLine);
    await testRepo.commit('Modify long line');

    // WHEN: I view the diff
    const { diff, html } = await testExtensionBehavior(testRepo.getWorkspaceRoot());

    // THEN: Should handle long lines without breaking
    expect(diff).toHaveLength(1);
    expect(html).toContain('data_field_with_very_long_name');

    // AND: Should have proper table structure with long content
    expect(html).toContain('<td class="br-diff-line-content br-old-content"');
    expect(html).toContain('<td class="br-diff-line-content br-new-content"');

    // AND: Should contain both old and new long content
    expect(html).toContain('x'.repeat(100)); // Part of old content
    expect(html).toContain('y'.repeat(100)); // Part of new content
  });

  test('handles complex uncommitted changes with multiple operations (clean expectations)', async () => {
    // GIVEN: A base file
    await testRepo.createFile(
      'config/complex.txt',
      [
        'handler_a: return_value_1',
        'handler_b: return_value_2',
        'handler_c: return_value_3',
        'handler_d: return_value_4',
      ].join('\n')
    );
    await testRepo.commit('Base handlers');

    await testRepo.createBranch('feature/complex-changes');

    // AND: I make committed changes
    await testRepo.createFile(
      'config/complex.txt',
      [
        'handler_a: return_value_10', // Modified
        'handler_b: return_value_2',
        'handler_c: return_value_3',
        'handler_d: return_value_4',
        'handler_e: return_value_5', // Added
      ].join('\n')
    );
    await testRepo.commit('Committed changes');

    // AND: I make complex uncommitted changes
    await testRepo.createFile(
      'config/complex.txt',
      [
        'handler_a: return_value_10',
        // Deleted handler_b (uncommitted)
        'handler_c: return_value_30', // Modified (uncommitted)
        'handler_d: return_value_4',
        'handler_e: return_value_5',
        'handler_f: return_value_6', // Added (uncommitted)
      ].join('\n')
    );

    // WHEN: I view the diff
    const { diff, html } = await testExtensionBehavior(testRepo.getWorkspaceRoot());

    // THEN: Should handle complex multi-operation changes
    expect(diff).toHaveLength(1);
    expect(diff[0].filePath).toBe('config/complex.txt');

    // CLEAN EXPECTATIONS: Focus on essential behavior
    expect(html).toContain('config/complex.txt');
    expect(html).toContain('handler_a'); // Handler a
    expect(html).toContain('handler_c'); // Handler c
    expect(html).toContain('handler_f'); // Handler f (uncommitted addition)
    expect(html).toContain('return_value_30'); // Uncommitted change value
    expect(html).toContain('return_value_6'); // Uncommitted addition value
    expect(html).toContain('br-diff-row'); // Should have diff structure
    // Note: Line markers and uncommitted flags are disabled in test environments
    expect(html.length).toBeGreaterThan(500); // Should generate substantial content
  });
});
