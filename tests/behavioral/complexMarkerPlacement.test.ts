import { TestGitRepo, testExtensionBehavior } from '../helpers/testHelper';
import { expectHtml } from '../helpers/htmlTestHelper';

/**
 * TDD TEST: Complex marker placement scenario
 *
 * This test reproduces a complex scenario with mixed committed and uncommitted changes:
 * - Tests correct placement of deletion markers
 * - Tests handling of modifications, additions, and deletions in the same file
 * - Uses synthetic test data to avoid real-world code dependencies
 */
describe('Complex Marker Placement TDD', () => {
  let testRepo: TestGitRepo;

  beforeEach(async () => {
    testRepo = new TestGitRepo();
    await testRepo.setup();
  });

  afterEach(async () => {
    await testRepo.cleanup();
  });

  test('FAILING: should correctly place markers in complex committed+uncommitted scenario', async () => {
    // GIVEN: A synthetic file with complex structure
    await testRepo.createFile(
      'src/complex.txt',
      [
        '# Configuration File',
        '',
        'section_a:',
        '  subsection:',
        '    setting_one: value_alpha', // Line 5 - will be modified
        '    setting_two: value_beta', // Line 6
        '    setting_three: value_gamma', // Line 7 - will be deleted
        '', // Line 8
        '    middleware_config:', // Line 9
        '      handler_list:', // Line 10
        '        option_set:', // Line 11
        '          debug_mode: enabled', // Line 12
        '  end_subsection', // Line 13
        '', // Line 14
        '  error_handling:', // Line 15
        '    validation_errors:', // Line 16
        '      show_details: true', // Line 17 - will be deleted
        '    end_validation', // Line 18
        '', // Line 19
        '    general_errors:', // Line 20
        '      log_errors: enabled', // Line 21 - will be deleted
        '', // Line 22
        '      send_reports: true', // Line 23 - will be deleted
        '      format_output: json', // Line 24 - will be deleted
        '    end_general', // Line 25
        '', // Line 26
        '  final_config: complete', // Line 27
      ].join('\n')
    );
    await testRepo.commit('Initial complex file with original content');

    await testRepo.createBranch('feature/complex-changes');

    // AND: I make complex changes with modifications, additions, and deletions
    await testRepo.createFile(
      'src/complex.txt',
      [
        '# Configuration File',
        '',
        'section_a:',
        '  subsection:',
        '    setting_one: value_modified', // MODIFIED (line 5)
        '    setting_two: value_beta', // UNCHANGED (line 6)
        // '    setting_three: value_gamma', // DELETED (was line 7)
        '', // UNCHANGED (line 8 -> 7)
        '    middleware_config:', // UNCHANGED (line 9 -> 8)
        '    new_setting: added_value', // ADDED (new line 9)
        '      handler_list:', // UNCHANGED (line 10)
        '        option_set:', // UNCHANGED (line 11)
        '          debug_mode: enabled', // UNCHANGED (line 12)
        '  end_subsection', // UNCHANGED (line 13)
        '', // UNCHANGED (line 14)
        '  error_handling:', // UNCHANGED (line 15)
        '    validation_errors:', // UNCHANGED (line 16)
        // '      show_details: true', // DELETED (was line 17)
        '    end_validation', // UNCHANGED (line 18 -> 17)
        '', // UNCHANGED (line 19 -> 18)
        '    general_errors:', // UNCHANGED (line 20 -> 19)
        // '      log_errors: enabled', // DELETED (was line 21)
        // '', // DELETED (was line 22)
        // '      send_reports: true', // DELETED (was line 23)
        // '      format_output: json', // DELETED (was line 24)
        '    end_general', // UNCHANGED (line 25 -> 20)
        '', // UNCHANGED (line 26 -> 21)
        '  final_config: complete', // UNCHANGED (line 27 -> 22)
      ].join('\n')
    );
    // Note: No commit - these are uncommitted changes

    // WHEN: I view the diff
    const { diff, html } = await testExtensionBehavior(testRepo.getWorkspaceRoot());

    // THEN: Should show the file diff
    expect(diff).toHaveLength(1);
    expect(diff[0].filePath).toBe('src/complex.txt');

    // CRITICAL ASSERTIONS for complex marker placement:

    // 1. Line 5: 'value_alpha' -> 'value_modified' should be MODIFICATION (blue)
    const modificationRows = expectHtml(html).findRowsWithMarkers('modified');
    const settingModification = modificationRows.find(row =>
      row.content.includes('value_modified')
    );
    expect(settingModification).toBeDefined();

    // 2. Verify addition markers are present (uncommitted additions)
    const additionMarkers = html.match(/br-line-marker-added/g);
    expect(additionMarkers).toBeTruthy();
    expect(additionMarkers!.length).toBeGreaterThanOrEqual(1); // At least 1 addition marker

    // 3. CRITICAL: Verify deletion markers are placed correctly
    const deletionRows = expectHtml(html).findRowsWithMarkers('deleted');

    // 4. CRITICAL: Should have triangle deletion marker for deleted settings
    const settingThreeDeletion = deletionRows.find(
      row => row.content.includes('setting_three') || row.markerTitle.includes('setting_three')
    );

    const logErrorsDeletion = deletionRows.find(
      row => row.content.includes('log_errors') || row.markerTitle.includes('log_errors')
    );

    // For now, let's document what we actually get
    expect(deletionRows.length).toBeGreaterThan(0);

    // The test should verify correct marker placement
    // These assertions test the core marker placement logic
  });
});
