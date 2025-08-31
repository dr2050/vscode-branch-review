import { VSCodeGutterCalculator, LineMarker } from '../../src/services/git/VSCodeGutterCalculator';
import { VSCodeLineMarkerProcessor } from '../../src/services/diff/VSCodeLineMarkerProcessor';
import { FileDiff, DiffHunk, DiffLine } from '../../src/services';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

describe('VSCode Line Markers', () => {
  let tempDir: string;
  let gutterCalculator: VSCodeGutterCalculator;
  let lineMarkerProcessor: VSCodeLineMarkerProcessor;

  beforeEach(() => {
    // Create a temporary directory for test files
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vscode-line-markers-test-'));
    gutterCalculator = new VSCodeGutterCalculator();
    lineMarkerProcessor = new VSCodeLineMarkerProcessor();
  });

  afterEach(() => {
    // Clean up temporary directory
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  describe('VSCodeGutterCalculator', () => {
    describe('Pure additions', () => {
      test('should mark all lines as added for new file', async () => {
        const filePath = 'new-file.txt';
        const currentContent = 'line 1\nline 2\nline 3';

        // Create current file
        fs.writeFileSync(path.join(tempDir, filePath), currentContent);

        // Initialize git repo and commit (no HEAD version of file)
        await execInDir(tempDir, 'git init');
        await execInDir(tempDir, 'git config user.email "test@example.com"');
        await execInDir(tempDir, 'git config user.name "Test User"');

        const markers = await gutterCalculator.getLineMarkers(filePath, tempDir);

        expect(markers).toEqual([
          { line: 1, type: 'added' },
          { line: 2, type: 'added' },
          { line: 3, type: 'added' },
        ]);
      });
    });

    describe('Pure deletions', () => {
      test('should mark deletion at correct position in current file', async () => {
        const filePath = 'test-file.txt';
        const originalContent = 'line 1\nline 2\nline 3\nline 4\nline 5';
        const currentContent = 'line 1\nline 4\nline 5'; // deleted lines 2 and 3

        // Setup git repo with original content
        await setupGitRepo(tempDir, filePath, originalContent);

        // Update to current content
        fs.writeFileSync(path.join(tempDir, filePath), currentContent);

        const markers = await gutterCalculator.getLineMarkers(filePath, tempDir);

        expect(markers).toEqual([
          { line: 2, type: 'deleted' }, // Deletion marker at line 2 in current file
        ]);
      });

      test('should handle multiple separate deletions', async () => {
        const filePath = 'test-file.txt';
        const originalContent = 'line 1\ndelete me\nline 3\ndelete me too\nline 5';
        const currentContent = 'line 1\nline 3\nline 5'; // deleted lines 2 and 4

        await setupGitRepo(tempDir, filePath, originalContent);
        fs.writeFileSync(path.join(tempDir, filePath), currentContent);

        const markers = await gutterCalculator.getLineMarkers(filePath, tempDir);

        expect(markers).toEqual([
          { line: 2, type: 'deleted' }, // First deletion
          { line: 3, type: 'deleted' }, // Second deletion (adjusted for first deletion)
        ]);
      });
    });

    describe('Pure additions', () => {
      test('should mark added lines correctly', async () => {
        const filePath = 'test-file.txt';
        const originalContent = 'line 1\nline 2\nline 3';
        const currentContent = 'line 1\nnew line\nline 2\nanother new line\nline 3';

        await setupGitRepo(tempDir, filePath, originalContent);
        fs.writeFileSync(path.join(tempDir, filePath), currentContent);

        const markers = await gutterCalculator.getLineMarkers(filePath, tempDir);

        expect(markers).toEqual([
          { line: 2, type: 'added' }, // 'new line'
          { line: 4, type: 'added' }, // 'another new line'
        ]);
      });
    });

    describe('Modifications', () => {
      test('should mark modified lines correctly', async () => {
        const filePath = 'test-file.txt';
        const originalContent = 'line 1\noriginal line\nline 3';
        const currentContent = 'line 1\nmodified line\nline 3';

        await setupGitRepo(tempDir, filePath, originalContent);
        fs.writeFileSync(path.join(tempDir, filePath), currentContent);

        const markers = await gutterCalculator.getLineMarkers(filePath, tempDir);

        expect(markers).toEqual([{ line: 2, type: 'modified' }]);
      });
    });

    describe('Complex scenarios', () => {
      test('should handle mixed additions, deletions, and modifications', async () => {
        const filePath = 'test-file.txt';
        const originalContent = 'keep line 1\ndelete me\nmodify me\nkeep line 4';
        const currentContent = 'keep line 1\nnew line\nmodified line\nkeep line 4\nadded at end';

        await setupGitRepo(tempDir, filePath, originalContent);
        fs.writeFileSync(path.join(tempDir, filePath), currentContent);

        const markers = await gutterCalculator.getLineMarkers(filePath, tempDir);

        // The vscode-diff algorithm treats this as modifications rather than separate add/delete
        // This is correct behavior - when content changes significantly, it's seen as modifications
        expect(markers).toContainEqual({ line: 2, type: 'modified' }); // new line (seen as modification)
        expect(markers).toContainEqual({ line: 3, type: 'modified' }); // modified line
        expect(markers).toContainEqual({ line: 5, type: 'added' }); // added at end
        expect(markers.length).toBe(3);
      });
    });

    describe('Edge cases', () => {
      test('should return empty array for identical files', async () => {
        const filePath = 'test-file.txt';
        const content = 'line 1\nline 2\nline 3';

        await setupGitRepo(tempDir, filePath, content);
        // Don't modify the file - it should be identical to HEAD

        const markers = await gutterCalculator.getLineMarkers(filePath, tempDir);

        expect(markers).toEqual([]);
      });

      test('should handle empty files', async () => {
        const filePath = 'empty-file.txt';
        const originalContent = '';
        const currentContent = '';

        await setupGitRepo(tempDir, filePath, originalContent);

        const markers = await gutterCalculator.getLineMarkers(filePath, tempDir);

        expect(markers).toEqual([]);
      });

      test('should handle file that does not exist', async () => {
        const markers = await gutterCalculator.getLineMarkers('nonexistent.txt', tempDir);

        expect(markers).toEqual([]);
      });
    });
  });

  describe('VSCodeLineMarkerProcessor', () => {
    test('should apply line markers to correct diff lines', async () => {
      // Create a sample FileDiff with various line types
      const fileDiff: FileDiff = {
        filePath: 'test-file.txt',
        status: 'modified',
        oldContent: 'old content',
        newContent: 'new content',
        hunks: [
          {
            oldStart: 1,
            oldLines: 5,
            newStart: 1,
            newLines: 6,
            lines: [
              { type: 'unchanged', oldLineNumber: 1, newLineNumber: 1, content: 'line 1' },
              { type: 'added', newLineNumber: 2, content: 'added line' },
              { type: 'unchanged', oldLineNumber: 2, newLineNumber: 3, content: 'line 3' },
              { type: 'removed', oldLineNumber: 3, content: 'removed line' },
              { type: 'unchanged', oldLineNumber: 4, newLineNumber: 4, content: 'line 4' },
              { type: 'added', newLineNumber: 5, content: 'another added line' },
              { type: 'unchanged', oldLineNumber: 5, newLineNumber: 6, content: 'line 6' },
            ],
          },
        ],
      };

      // Mock the git service to return specific line markers
      const mockGitService = {
        getLineMarkers: jest.fn().mockResolvedValue([
          { line: 2, type: 'added' },
          { line: 4, type: 'deleted' },
          { line: 5, type: 'added' },
        ]),
      };

      // Replace the git service
      (lineMarkerProcessor as any).gitService = mockGitService;

      // Apply line markers
      await (lineMarkerProcessor as any).applyLineMarkersToFile(fileDiff);

      // Check that markers were applied correctly
      const allLines = fileDiff.hunks.flatMap(hunk => hunk.lines);

      // Line 2 should have added marker
      const line2 = allLines.find(line => line.newLineNumber === 2);
      expect(line2?.lineMarker).toEqual({
        type: 'added',
        visible: true,
        style: 'line',
      });

      // Line 4 should have deleted marker
      const line4 = allLines.find(line => line.newLineNumber === 4);
      expect(line4?.lineMarker).toEqual({
        type: 'deleted',
        visible: true,
        style: 'triangle',
      });

      // Line 5 should have added marker
      const line5 = allLines.find(line => line.newLineNumber === 5);
      expect(line5?.lineMarker).toEqual({
        type: 'added',
        visible: true,
        style: 'line',
      });
    });

    test('should handle multiple lines with same newLineNumber', async () => {
      const fileDiff: FileDiff = {
        filePath: 'test-file.txt',
        status: 'modified',
        oldContent: 'old content',
        newContent: 'new content',
        hunks: [
          {
            oldStart: 1,
            oldLines: 3,
            newStart: 1,
            newLines: 3,
            lines: [
              { type: 'unchanged', oldLineNumber: 1, newLineNumber: 1, content: 'line 1' },
              { type: 'unchanged', oldLineNumber: 2, newLineNumber: 2, content: 'line 2 first' },
              { type: 'unchanged', oldLineNumber: 3, newLineNumber: 2, content: 'line 2 second' }, // Duplicate newLineNumber
              { type: 'unchanged', oldLineNumber: 4, newLineNumber: 3, content: 'line 3' },
            ],
          },
        ],
      };

      const mockGitService = {
        getLineMarkers: jest.fn().mockResolvedValue([{ line: 2, type: 'modified' }]),
      };

      (lineMarkerProcessor as any).gitService = mockGitService;
      await (lineMarkerProcessor as any).applyLineMarkersToFile(fileDiff);

      // Should apply to first available line without marker
      const allLines = fileDiff.hunks.flatMap(hunk => hunk.lines);
      const linesWithMarkers = allLines.filter(line => line.lineMarker);

      expect(linesWithMarkers).toHaveLength(1);
      expect(linesWithMarkers[0].lineMarker?.type).toBe('modified');
    });

    test('should handle no matching lines gracefully', async () => {
      const fileDiff: FileDiff = {
        filePath: 'test-file.txt',
        status: 'modified',
        oldContent: 'old content',
        newContent: 'new content',
        hunks: [
          {
            oldStart: 1,
            oldLines: 2,
            newStart: 1,
            newLines: 2,
            lines: [
              { type: 'unchanged', oldLineNumber: 1, newLineNumber: 1, content: 'line 1' },
              { type: 'unchanged', oldLineNumber: 2, newLineNumber: 2, content: 'line 2' },
            ],
          },
        ],
      };

      const mockGitService = {
        getLineMarkers: jest.fn().mockResolvedValue([
          { line: 5, type: 'added' }, // Line 5 doesn't exist in diff
        ]),
      };

      (lineMarkerProcessor as any).gitService = mockGitService;

      // Should not throw error
      await expect(
        (lineMarkerProcessor as any).applyLineMarkersToFile(fileDiff)
      ).resolves.not.toThrow();

      // No markers should be applied
      const allLines = fileDiff.hunks.flatMap(hunk => hunk.lines);
      const linesWithMarkers = allLines.filter(line => line.lineMarker);
      expect(linesWithMarkers).toHaveLength(0);
    });
  });
});

// Helper functions
async function execInDir(dir: string, command: string): Promise<string> {
  const { exec } = require('child_process');
  const { promisify } = require('util');
  const execAsync = promisify(exec);

  const { stdout } = await execAsync(command, { cwd: dir });
  return stdout;
}

async function setupGitRepo(dir: string, filePath: string, content: string): Promise<void> {
  // Initialize git repo
  await execInDir(dir, 'git init');
  await execInDir(dir, 'git config user.email "test@example.com"');
  await execInDir(dir, 'git config user.name "Test User"');

  // Create and commit file
  fs.writeFileSync(path.join(dir, filePath), content);
  await execInDir(dir, `git add "${filePath}"`);
  await execInDir(dir, 'git commit -m "Initial commit"');
}
