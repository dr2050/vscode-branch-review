import * as cheerio from 'cheerio';

/**
 * ⚠️  BEHAVIORAL TESTS: Use safeTestHelper.ts or visualTestHelper.ts instead!
 *
 * This file contains low-level HTML testing utilities that can make tests unclear.
 * For behavioral tests, prefer:
 *
 * ✅ VisualDiffTester (from visualTestHelper.ts) - for visual diff testing
 * ✅ Simple expect(html).toContain() - for basic assertions
 * ✅ safeTestHelper.ts - for debugging (TDD/debug tests only)
 *
 * ❌ Direct usage of expectRow(), expectRowCount(), expectFileSection()
 */

export interface ExpectedTableRow {
  rowIndex: number; // 0-based index of the row in the table
  rowClass: string; // CSS class for the <tr> element
  oldLineNumber?: number | null; // Line number in old file (null for added lines)
  newLineNumber?: number | null; // Line number in new file (null for removed lines)
  oldContent?: string; // Content in old file
  newContent?: string; // Content in new file
  hasMarker?: boolean; // Whether this row should have a line marker
  markerType?: 'added' | 'deleted' | 'modified'; // Type of marker
  markerTitle?: string; // Tooltip text for the marker
  isUncommitted?: boolean; // Whether this change is uncommitted
}

export class HtmlDiffTester {
  private $: any;
  private diffRows: any;

  constructor(html: string) {
    this.$ = cheerio.load(html);
    this.diffRows = this.$('tr.br-diff-row');
  }

  /**
   * Verify that the HTML contains a file section with the correct name and stimulus controller
   * Also filters diffRows to only those within this file section
   */
  expectFileSection(fileName: string): this {
    const fileDiv = this.$(`div[data-controller="file"][data-file-file-path-value="${fileName}"]`);
    expect(fileDiv.length).toBe(1);
    expect(fileDiv.text()).toContain(fileName);

    // Filter diffRows to only those within this file section
    const fileSection = fileDiv.closest('.br-file');
    this.diffRows = fileSection.find('.br-diff-row');

    return this;
  }

  /**
   * Verify the total number of diff rows
   */
  expectRowCount(count: number): this {
    expect(this.diffRows.length).toBe(count);
    return this;
  }

  /**
   * Verify a specific table row has the expected structure and content
   */
  expectRow(expected: ExpectedTableRow): this {
    const row = this.diffRows.eq(expected.rowIndex);
    expect(row.length).toBe(1);

    // Check row CSS class
    expect(row.hasClass(expected.rowClass.replace('br-diff-row ', ''))).toBe(true);

    // Get the four table cells
    const cells = row.find('td');
    expect(cells.length).toBe(4);

    const oldLineNumCell = cells.eq(0);
    const oldContentCell = cells.eq(1);
    const newLineNumCell = cells.eq(2);
    const newContentCell = cells.eq(3);

    // Check old line number
    expect(oldLineNumCell.hasClass('br-diff-line-num')).toBe(true);
    expect(oldLineNumCell.hasClass('br-old-line-num')).toBe(true);
    if (expected.oldLineNumber !== undefined) {
      if (expected.oldLineNumber === null) {
        expect(oldLineNumCell.text().trim()).toBe('');
      } else {
        expect(oldLineNumCell.text().trim()).toBe(expected.oldLineNumber.toString());
      }
    }

    // Check old content
    expect(oldContentCell.hasClass('br-diff-line-content')).toBe(true);
    expect(oldContentCell.hasClass('br-old-content')).toBe(true);
    if (expected.oldContent !== undefined) {
      if (expected.oldContent === null || expected.oldContent === '') {
        expect(oldContentCell.text().trim()).toBe('');
      } else {
        expect(oldContentCell.text()).toContain(expected.oldContent);
      }
    }

    // Check new line number and marker
    expect(newLineNumCell.hasClass('br-diff-line-num')).toBe(true);
    expect(newLineNumCell.hasClass('br-new-line-num')).toBe(true);

    if (expected.hasMarker) {
      const marker = newLineNumCell.find('span.br-line-marker');
      expect(marker.length).toBe(1);

      if (expected.markerType) {
        expect(marker.hasClass(`br-line-marker-${expected.markerType}`)).toBe(true);
      }

      if (expected.markerTitle) {
        expect(marker.attr('title')).toBe(expected.markerTitle);
      }
    } else {
      const marker = newLineNumCell.find('span.br-line-marker');
      expect(marker.length).toBe(0);
    }

    if (expected.newLineNumber !== undefined) {
      if (expected.newLineNumber === null) {
        // For removed lines, the cell might be empty or contain only the marker
        const textWithoutMarker = newLineNumCell
          .clone()
          .find('span.br-line-marker')
          .remove()
          .end()
          .text()
          .trim();
        expect(textWithoutMarker).toBe('');
      } else {
        expect(newLineNumCell.text()).toContain(expected.newLineNumber.toString());
      }
    }

    // Check new content
    expect(newContentCell.hasClass('br-diff-line-content')).toBe(true);
    expect(newContentCell.hasClass('br-new-content')).toBe(true);
    if (expected.newContent !== undefined) {
      if (expected.newContent === null || expected.newContent === '') {
        expect(newContentCell.text().trim()).toBe('');
      } else {
        expect(newContentCell.text()).toContain(expected.newContent);
      }
    }

    return this;
  }

  /**
   * Verify that rows appear in the correct order by checking their content
   */
  expectRowOrder(...contentPieces: string[]): this {
    const htmlText = this.$.html();
    const positions = contentPieces.map(content => htmlText.indexOf(content));

    for (let i = 1; i < positions.length; i++) {
      expect(positions[i - 1]).toBeLessThan(positions[i]);
    }

    return this;
  }

  /**
   * Verify that only uncommitted changes have markers
   */
  expectOnlyUncommittedChangesHaveMarkers(): this {
    const markers = this.$('span.br-line-marker');
    markers.each((_: number, marker: any) => {
      const title = this.$(marker).attr('title');
      expect(title).toContain('Uncommitted');
    });
    return this;
  }

  /**
   * Verify the exact number of markers of a specific type
   */
  expectMarkerCount(type: 'added' | 'deleted' | 'modified', count: number): this {
    const markers = this.$(`.br-line-marker-${type}`);
    expect(markers.length).toBe(count);
    return this;
  }

  /**
   * Get debug information about all rows (useful for debugging tests)
   */
  debugRows(): void {
    console.log(`Found ${this.diffRows.length} diff rows:`);
    this.diffRows.each((index: number, row: any) => {
      const $row = this.$(row);
      const cells = $row.find('td');
      const oldLineNum = cells.eq(0).text().trim();
      const oldContent = cells.eq(1).text().trim();
      const newLineNum = cells.eq(2).text().trim();
      const newContent = cells.eq(3).text().trim();
      const marker = cells.eq(2).find('span.br-line-marker');
      const markerInfo =
        marker.length > 0 ? `[${marker.attr('class')} - ${marker.attr('title')}]` : '[no marker]';

      console.log(
        `Row ${index}: ${$row.attr('class')} | Old: ${oldLineNum}:"${oldContent}" | New: ${newLineNum}:"${newContent}" | Marker: ${markerInfo}`
      );
    });
  }

  /**
   * Find all rows that have markers of a specific type
   */
  findRowsWithMarkers(
    markerType: 'added' | 'modified' | 'deleted'
  ): Array<{ content: string; markerTitle: string }> {
    const rows: Array<{ content: string; markerTitle: string }> = [];
    const markers = this.$(`span.br-line-marker-${markerType}`);

    markers.each((_: number, marker: any) => {
      const row = this.$(marker).closest('tr.br-diff-row');
      const content = row.find('td').text();
      const markerTitle = this.$(marker).attr('title') || '';
      rows.push({ content, markerTitle });
    });

    return rows;
  }
}

/**
 * Create a new HTML diff tester for the given HTML
 */
export function expectHtml(html: string): HtmlDiffTester {
  return new HtmlDiffTester(html);
}
