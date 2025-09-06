// File Tree Integration Test
import { TestGitRepo, testExtensionBehavior } from '../helpers/testHelper';

describe('File Tree Integration', () => {
  let testRepo: TestGitRepo;

  beforeEach(async () => {
    testRepo = new TestGitRepo();
    await testRepo.setup();
  });

  afterEach(async () => {
    await testRepo.cleanup();
  });

  test('should include file tree in diff HTML when files are present', async () => {
    // GIVEN: A repo with multiple files changed
    await testRepo.createFile(
      'src/components/Button.tsx',
      'const Button = () => <button>Click</button>;'
    );
    await testRepo.createFile('src/utils/helpers.ts', 'export const helper = () => "help";');
    await testRepo.commit('Initial commit');

    // AND: I create a branch and modify both files
    await testRepo.createBranch('feature-branch');
    await testRepo.createFile(
      'src/components/Button.tsx',
      'const Button = () => <button>Click Me!</button>;'
    );
    await testRepo.createFile('src/utils/helpers.ts', 'export const helper = () => "help me";');
    await testRepo.commit('Update files');

    // WHEN: I view the diff
    const { diff, html } = await testExtensionBehavior(testRepo.getWorkspaceRoot());

    // THEN: File tree sidebar should be present
    expect(html).toContain('br-file-tree-sidebar');
    expect(html).toContain('data-controller="file-tree"');

    // AND: Toggle button should be present in header
    expect(html).toContain('br-file-tree-toggle-btn');
    expect(html).toContain('data-action="click->file-tree#toggle"');
    expect(html).toContain('data-file-tree-target="toggleBtn"');

    // AND: Sidebar panel should be present
    expect(html).toContain('br-file-tree-panel');
    expect(html).toContain('br-file-tree-overlay');

    // AND: File tree should show correct file count in button and header
    expect(html).toContain('<span class="br-file-count">2</span>');
    expect(html).toContain('Files changed (2)');

    // AND: Both files should be listed in the file tree
    expect(html).toContain('src/components/Button.tsx');
    expect(html).toContain('src/utils/helpers.ts');

    // AND: File tree items should have navigation actions
    expect(html).toContain('data-action="click->file-tree#navigateToFile"');
    expect(html).toContain('data-file-path="src/components/Button.tsx"');
    expect(html).toContain('data-file-path="src/utils/helpers.ts"');
  });

  test('should not include file tree when no files are present (empty diff)', async () => {
    // GIVEN: A repo with content but no changes
    await testRepo.createFile('unchanged.txt', 'This file will not change');
    await testRepo.commit('Initial commit');

    // AND: I create a branch but make no changes
    await testRepo.createBranch('no-changes');

    // WHEN: I view the diff
    const { diff, html } = await testExtensionBehavior(testRepo.getWorkspaceRoot());

    // THEN: No files should be in the diff
    expect(diff).toHaveLength(0);

    // AND: File tree sidebar should not be present in empty diff
    expect(html).not.toContain('br-file-tree-sidebar');
    expect(html).not.toContain('data-controller="file-tree"');
    expect(html).not.toContain('br-file-tree-toggle-btn');

    // AND: Should show empty diff message instead
    expect(html).toContain('br-empty-diff');
  });

  test('should include file tree with proper HTML structure and classes', async () => {
    // GIVEN: A repo with a single file
    await testRepo.createFile('test-file.txt', 'original content');
    await testRepo.commit('Initial commit');

    // AND: I create a branch and modify the file
    await testRepo.createBranch('feature-branch');
    await testRepo.createFile('test-file.txt', 'original content\nTest content added');
    await testRepo.commit('Add test content');

    // WHEN: I view the diff
    const { diff, html } = await testExtensionBehavior(testRepo.getWorkspaceRoot());

    // THEN: File tree sidebar structure should be correct
    expect(html).toContain('<div class="br-file-tree-sidebar" data-controller="file-tree">');
    expect(html).toContain('<button class="br-btn br-file-tree-toggle-btn"');
    expect(html).toContain('data-file-tree-target="toggleBtn"');
    expect(html).toContain('<div class="br-file-tree-panel"');
    expect(html).toContain('data-file-tree-target="panel"');
    expect(html).toContain('<div class="br-file-tree-overlay"');
    expect(html).toContain('data-file-tree-target="overlay"');
    expect(html).toContain('<div class="br-file-tree-content"');
    expect(html).toContain('data-file-tree-target="content"');

    // AND: File tree item structure should be correct
    expect(html).toContain('<div class="br-file-tree-item"');
    expect(html).toContain('<div class="br-file-tree-item-content">');
    expect(html).toContain('<svg class="br-file-tree-file-icon"');
    expect(html).toContain('<span class="br-file-tree-file-name">test-file.txt</span>');
    expect(html).toContain('<div class="br-file-tree-stats">');

    // AND: Should show file count in both button and header
    expect(html).toContain('<span class="br-file-count">1</span>');
    expect(html).toContain('Files changed (1)');
  });
});
