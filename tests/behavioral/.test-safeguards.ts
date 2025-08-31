/**
 * Test file to verify safeguards prevent unclear methods
 * This file should produce ESLint errors when linted.
 *
 * DO NOT COMMIT THIS FILE - IT'S ONLY FOR TESTING SAFEGUARDS
 */

import { expectHtml } from '../helpers/htmlTestHelper';

// These should trigger ESLint errors:
test('safeguard test', () => {
  const html = '<div>test</div>';

  // ❌ This should error: "Use visual format instead of expectRow()"
  expectHtml(html).expectRow({ rowIndex: 0 });

  // ❌ This should error: "Use visual format or simple expect().toContain()"
  expectHtml(html).expectRowCount(5);

  // ❌ This should error: "Use expect(html).toContain() instead"
  expectHtml(html).expectFileSection('test.js');
});
