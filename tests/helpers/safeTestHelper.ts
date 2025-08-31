/**
 * Safe Test Helper - Only exposes clean, approved testing methods
 *
 * This module prevents usage of unclear methods like expectRow() in behavioral tests.
 * Use this instead of importing htmlTestHelper directly in behavioral tests.
 */

import { HtmlDiffTester } from './htmlTestHelper';

// Create a safe wrapper that only exposes clean methods
export interface SafeHtmlTester {
  // Debugging methods (only for TDD/debug tests)
  debugRows(): void;
  findRowsWithMarkers(markerType: string): Array<{ content: string; markerTitle?: string }>;
}

// Main safe expectation function - only allows basic file checks
export function expectHtml(html: string): SafeHtmlTester {
  const fullTester = new HtmlDiffTester(html);

  return {
    debugRows: () => fullTester.debugRows(),
    findRowsWithMarkers: (markerType: string) => fullTester.findRowsWithMarkers(markerType),
  };
}

/**
 * BEHAVIORAL TESTS SHOULD USE:
 *
 * ✅ PREFERRED: Visual format with VisualDiffTester
 * ✅ ALLOWED: Basic expect(html).toContain() for simple checks
 *
 * ❌ AVOID: expectRow(), expectRowCount(), expectFileSection()
 *
 * Example good usage:
 * ```typescript
 * // Visual format (preferred)
 * const visualTester = new VisualDiffTester(testRepo, 'file.js');
 * await visualTester.runTest({
 *   expected: dedent(`
 *     1 | old line [red] | 1 | new line [grn]
 *   `)
 * });
 *
 * // Simple expectations (allowed)
 * expect(html).toContain('filename.js');
 * expect(html).toContain('br-line-marker-modified');
 * expect(html).not.toContain('unwanted-content');
 * ```
 */
