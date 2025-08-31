import { TestGitRepo, testExtensionBehavior } from './testHelper';
import { expectHtml } from './htmlTestHelper';

export interface VisualTestSpec {
  setup: {
    initial: string;
    committed?: string;
    uncommitted?: string;
  };
  expected: string;
}

export class VisualDiffTester {
  constructor(
    private testRepo: TestGitRepo,
    private fileName: string = 'test.rb'
  ) {}

  async runTest(spec: VisualTestSpec): Promise<void> {
    // Setup initial state
    await this.testRepo.createFile(this.fileName, spec.setup.initial);
    await this.testRepo.commit('Initial commit');
    await this.testRepo.createBranch('feature/test');

    // Apply committed changes if any
    if (spec.setup.committed) {
      await this.testRepo.createFile(this.fileName, spec.setup.committed);
      await this.testRepo.commit('Committed changes');
    }

    // Apply uncommitted changes if any
    if (spec.setup.uncommitted) {
      await this.testRepo.createFile(this.fileName, spec.setup.uncommitted);
    }

    // Generate diff and validate
    const { html } = await testExtensionBehavior(this.testRepo.getWorkspaceRoot());
    this.validateVisualExpectation(html, spec.expected);
  }

  private validateVisualExpectation(html: string, expected: string): void {
    // Handle empty diff case
    if (!expected.trim()) {
      // For empty diffs, expect no file section or diff rows
      expect(html).not.toContain(`data-file-file-path-value="${this.fileName}"`);
      expect(html).not.toContain('class="br-diff-row"'); // Actual HTML element, not CSS
      return;
    }

    // Parse the expected visual format and validate against actual HTML
    const lines = expected
      .trim()
      .split('\n')
      .filter(line => line.trim());
    const expectations = lines.map(line => this.parseVisualLine(line));

    const htmlTester = expectHtml(html).expectFileSection(this.fileName);
    htmlTester.expectRowCount(expectations.length);

    expectations.forEach((exp, index) => {
      htmlTester.expectRow({
        rowIndex: index,
        rowClass: this.getRowClass(exp.oldBg, exp.newBg),
        oldLineNumber: exp.oldLineNum,
        newLineNumber: exp.newLineNum,
        oldContent: exp.oldContent.trim(),
        newContent: exp.newContent.trim(),
        hasMarker: exp.marker !== null,
        markerType: exp.marker?.type,
        markerTitle: exp.marker?.title,
      });
    });
  }

  private parseVisualLine(line: string) {
    // Parse format: "1 | content [gry] | 2 [blu] | content [grn]"
    const parts = line.split('|').map(p => p.trim());

    const leftSide = parts[0]; // "1" or ""
    const oldSide = parts[1]; // "content [gry]"
    const rightSide = parts[2]; // "2 [blu]" or "2"
    const newSide = parts[3]; // "content [grn]"

    const oldLineNum =
      leftSide && leftSide.trim() !== '' && leftSide.trim() !== 'N/A'
        ? parseInt(leftSide)
        : undefined;
    const { content: oldContent, bg: oldBg } = this.parseContentAndBg(oldSide);

    const { lineNum: newLineNum, marker } = this.parseRightSide(rightSide);
    const { content: newContent, bg: newBg } = this.parseContentAndBg(newSide);

    return {
      oldLineNum,
      newLineNum,
      oldContent,
      newContent,
      oldBg,
      newBg,
      marker,
    };
  }

  private parseContentAndBg(text: string) {
    const bgMatch = text.match(/\[(gry|red|grn|blu|---)\]/);
    const bg = bgMatch ? bgMatch[1] : 'gry';
    let content = text.replace(/\s*\[(gry|red|grn|blu|---)\]\s*/, '').trim();

    // Handle empty content (e.g., for deletions)
    if (content === '' || bg === '---') {
      content = '';
    }

    return { content, bg };
  }

  private parseRightSide(text: string) {
    // Handle "N/A [red]" case (deletions with markers)
    const naMarkerMatch = text.match(/N\/A\s*\[(blu|red|grn)\]/);
    if (naMarkerMatch) {
      return {
        lineNum: undefined,
        marker: {
          type: this.getMarkerType(naMarkerMatch[1]),
          title: this.getMarkerTitle(naMarkerMatch[1]),
        },
      };
    }

    // Handle "123 [blu]" case (line numbers with markers)
    const markerMatch = text.match(/(\d+)\s*\[(blu|red|grn)\]/);
    if (markerMatch) {
      return {
        lineNum: parseInt(markerMatch[1]),
        marker: {
          type: this.getMarkerType(markerMatch[2]),
          title: this.getMarkerTitle(markerMatch[2]),
        },
      };
    }

    // Handle plain "N/A" case (deletions without markers)
    if (text.trim() === 'N/A') {
      return { lineNum: undefined, marker: null };
    }

    // Handle plain number case
    const lineNum = parseInt(text);
    return { lineNum: isNaN(lineNum) ? undefined : lineNum, marker: null };
  }

  private getRowClass(oldBg: string, newBg: string): string {
    let classes = ['br-diff-row'];

    if (oldBg === 'red' && newBg === 'grn') {
      classes.push('br-line-modified');
    } else if (newBg === 'grn' || newBg === 'added') {
      classes.push('br-line-added');
    } else if (oldBg === 'red' || oldBg === '---') {
      classes.push('br-line-removed');
    }

    return classes.join(' ');
  }

  private getMarkerType(color: string): 'modified' | 'deleted' | 'added' | undefined {
    switch (color) {
      case 'blu':
        return 'modified';
      case 'red':
        return 'deleted';
      case 'grn':
        return 'added';
      default:
        return undefined;
    }
  }

  private getMarkerTitle(color: string): string {
    switch (color) {
      case 'blu':
        return '🔵 Uncommitted Modification - This line was changed in your working directory but not yet committed';
      case 'red':
        return '🔴 Uncommitted Deletion - Content was deleted in your working directory but not yet committed';
      case 'grn':
        return '🟢 Uncommitted Addition - This line was added in your working directory but not yet committed';
      default:
        return '';
    }
  }
}

// Helper function to create visual tests
export function createVisualTest(fileName: string = 'test.rb') {
  return (testRepo: TestGitRepo) => new VisualDiffTester(testRepo, fileName);
}

// Template string helper for better formatting
export function dedent(str: string): string {
  const lines = str.split('\n');
  const nonEmptyLines = lines.filter(line => line.trim());
  if (nonEmptyLines.length === 0) return '';

  const minIndent = Math.min(
    ...nonEmptyLines.map(line => {
      const match = line.match(/^(\s*)/);
      return match ? match[1].length : 0;
    })
  );

  return lines
    .map(line => line.slice(minIndent))
    .join('\n')
    .trim();
}
