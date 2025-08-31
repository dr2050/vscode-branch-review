import { TestGitRepo, testExtensionBehavior } from '../helpers/testHelper';
import { expectHtml } from '../helpers/htmlTestHelper';
import { VisualDiffTester, dedent } from '../helpers/visualTestHelper';

/**
 * BEHAVIOR: Uncommitted changes show visual line markers
 *
 * Tests that uncommitted changes (not yet committed) display the correct
 * visual markers: green for additions, red triangles/lines for deletions,
 * blue for modifications
 */
describe('Uncommitted Change Markers', () => {
  let testRepo: TestGitRepo;

  beforeEach(async () => {
    testRepo = new TestGitRepo();
    await testRepo.setup();
  });

  afterEach(async () => {
    await testRepo.cleanup();
  });

  test('VISUAL: shows green addition markers for uncommitted new lines', async () => {
    const visualTester = new VisualDiffTester(testRepo, 'src/app.js');

    await visualTester.runTest({
      setup: {
        initial: dedent(`
          function main() {
            console.log("start");
          }
        `),
        uncommitted: dedent(`
          function main() {
            console.log("start");
            console.log("processing...");
            console.log("done");
          }
        `),
      },
      expected: dedent(`
        1  | function main() {     [gry] | 1        | function main() {             [gry]
        2  | console.log("start"); [gry] | 2        | console.log("start");         [gry]
        N/A|                       [---] | 3 [grn]  | console.log("processing..."); [grn]
        N/A|                       [---] | 4 [grn]  | console.log("done");          [grn]
        3  | }                     [gry] | 5        | }                             [gry]
      `),
    });

    // VISUAL EXPLANATION:
    // Shows uncommitted additions (new lines added but not committed)
    // N/A in old line number means "no corresponding old line" (pure addition)
    // Green markers indicate uncommitted additions
    // Legend: [gry]=grey [red]=red [grn]=green [blu]=blue marker
  });

  test('VISUAL: shows red deletion markers for uncommitted deleted lines', async () => {
    const visualTester = new VisualDiffTester(testRepo, 'config/settings.js');

    await visualTester.runTest({
      setup: {
        initial: dedent(`
          module.exports = {
            debug: true,
            verbose: true,
            logLevel: "info"
          };
        `),
        uncommitted: dedent(`
          module.exports = {
            debug: true,
            logLevel: "info"
          };
        `),
      },
      expected: dedent(`
        1 | module.exports = { [gry] | 1        | module.exports = { [gry]
        2 | debug: true,       [gry] | 2        | debug: true,       [gry]
        3 | verbose: true,     [red] | N/A      |                    [---]
        4 | logLevel: "info"   [gry] | 3 [red]  | logLevel: "info"   [gry]
        5 | };                 [gry] | 4        | };                 [gry]
      `),
    });

    // VISUAL EXPLANATION:
    // Shows uncommitted deletion: "verbose: true," line was removed
    // Row 3 shows the deleted line explicitly (br-line-removed)
    // Row 4 (line 3 in new file) shows a red triangle marker indicating deletion above
    // The marker appears on the line AFTER the deletion to indicate content was deleted
    // Legend: [gry]=unchanged [red]=deletion marker [---]=empty content
  });

  test('VISUAL: shows blue modification markers for uncommitted changed lines', async () => {
    const visualTester = new VisualDiffTester(testRepo, 'src/constants.js');

    await visualTester.runTest({
      setup: {
        initial: dedent(`
          const API_URL = "http://localhost:3000";
          const TIMEOUT = 5000;
          const VERSION = "1.0.0";
        `),
        uncommitted: dedent(`
          const API_URL = "https://api.example.com";
          const TIMEOUT = 10000;
          const VERSION = "1.0.0";
        `),
      },
      expected: dedent(`
        1 | const API_URL = "http://localhost:3000"; [red] | 1 [blu] | const API_URL = "https://api.example.com"; [grn]
        2 | const TIMEOUT = 5000;                    [red] | 2 [blu] | const TIMEOUT = 10000;                    [grn]
        3 | const VERSION = "1.0.0";                 [gry] | 3       | const VERSION = "1.0.0";                 [gry]
      `),
    });

    // VISUAL EXPLANATION:
    // Shows uncommitted modifications (old value → new value)
    // Blue markers indicate uncommitted modifications
    // Line 3 unchanged, so no marker
    // Legend: [gry]=grey [red]=red [grn]=green [blu]=blue marker
  });

  test('VISUAL: shows no markers for committed changes (only uncommitted get markers)', async () => {
    const visualTester = new VisualDiffTester(testRepo, 'src/helper.js');

    await visualTester.runTest({
      setup: {
        initial: dedent(`
          function helper() { return "old"; }
        `),
        committed: dedent(`
          function helper() { return "new"; }
        `),
      },
      expected: dedent(`
        1 | function helper() { return "old"; } [red] | 1 | function helper() { return "new"; } [grn]
      `),
    });

    // VISUAL EXPLANATION:
    // Shows committed changes without any markers
    // Red background = old content, Green background = new content
    // NO markers because these are committed changes, not uncommitted
    // Only uncommitted changes get visual markers (triangles/colored indicators)
    // Legend: [gry]=unchanged [red]=old content [grn]=new content (NO MARKERS)
  });

  test('VISUAL: shows markers for mixed committed and uncommitted changes', async () => {
    const visualTester = new VisualDiffTester(testRepo, 'src/mixed.js');

    await visualTester.runTest({
      setup: {
        initial: dedent(`
          const A = 1;
          const B = 2;
          const C = 3;
        `),
        committed: dedent(`
          const A = 10;
          const B = 2;
          const C = 3;
        `),
        uncommitted: dedent(`
          const A = 10;
          const B = 20;
          const C = 3;
        `),
      },
      expected: dedent(`
        1 | const A = 1;  [red] | 1       | const A = 10; [grn]
        2 | const B = 2;  [red] | 2 [blu] | const B = 20; [grn]
        3 | const C = 3;  [gry] | 3       | const C = 3;  [gry]
      `),
    });

    // VISUAL EXPLANATION:
    // Mixed scenario: committed changes + uncommitted changes
    // Line 1: A=1→A=10 is a committed change (red→green, NO marker)
    // Line 2: B=2→B=20 is an uncommitted change (red→green WITH blue marker)
    // Line 3: C unchanged (grey, no marker)
    // Only uncommitted changes get markers, committed changes do not
    // Legend: [gry]=unchanged [red]=old [grn]=new [blu]=uncommitted marker
  });
});
