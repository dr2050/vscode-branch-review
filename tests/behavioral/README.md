# Behavioral Tests Guidelines

## 🎯 Testing Philosophy

Behavioral tests should be **clear**, **maintainable**, and **self-documenting**. They test the system's behavior from a user's perspective, not implementation details.

## ✅ Approved Testing Methods

### 1. **Visual Diff Testing (Preferred)**

Use the visual format for complex diff scenarios:

```typescript
import { VisualDiffTester, dedent } from '../helpers/visualTestHelper';

const visualTester = new VisualDiffTester(testRepo, 'file.js');
await visualTester.runTest({
  setup: {
    initial: 'old content',
    committed: 'committed change',
    uncommitted: 'uncommitted change'
  },
  expected: dedent(`
    1 | old content    [red] | 1        | committed change    [gry]
    N/A|               [---] | 2 [grn]  | uncommitted change  [grn]
  `)
});
```

**Benefits:**
- 🎨 **Visual clarity**: Instantly see what the diff should look like
- 🔍 **Debugging**: Easy to spot differences between expected vs actual
- 📝 **Self-documenting**: Tests read like living documentation
- 🚫 **N/A support**: Clear representation of pure additions/deletions

### 2. **Simple Assertions (Allowed but discouraged)**

For basic checks, use standard Jest expectations:

```typescript
expect(html).toContain('filename.js');
expect(html).toContain('br-line-marker-modified');
expect(html).not.toContain('unwanted-content');
expect(diff).toHaveLength(2);
expect(diff[0].status).toBe('modified');
```

## ❌ Prohibited Methods

### **Don't Use These in Behavioral Tests:**

- `expectRow()` - Too brittle and unclear
- `expectRowCount()` - Use visual format or simple assertions
- `expectFileSection()` - Use `expect(html).toContain('filename')`

These methods create **unclear**, **brittle** tests that are hard to understand and maintain.

## 🔧 ESLint Protection

The `.eslintrc.js` file in this directory will catch prohibited method usage:

```javascript
// This will error:
expectHtml(html).expectRow({ /* ... */ });  // ❌ Error!

// This is approved:
expect(html).toContain('expected-content');  // ✅ Good!
```

## 🎨 Visual Format Reference

**IMPORTANT: Visual Diff Testing represents the actual HTML structure produced by the extension.**

The format validates the rendered HTML table rows: `oldLineNum | oldContent [bg] | newLineNum [marker] | newContent [bg]`

### Format Structure:
```
1 | old content [red] | 2 [blu] | new content [grn]
│   │               │   │   │     │               │
│   │               │   │   │     │               └─ New content background color
│   │               │   │   │     └─ New content text
│   │               │   │   └─ Line marker type (if any)
│   │               │   └─ New line number
│   │               └─ Old content background color
│   └─ Old content text
└─ Old line number
```

### Background Colors (content):
- `[gry]` - Grey: Unchanged content
- `[red]` - Red: Removed content
- `[grn]` - Green: Added content
- `[---]` - Empty content (for N/A columns)

### Line Markers (after line number):
- `[blu]` - Blue: Uncommitted modified line
- `[red]` - Red: Uncommitted deleted line
- `[grn]` - Green: Uncommitted added line

### Line Numbers:
- Use actual Git line numbers: `1, 2, 3, 4, 5`
- Use `N/A` for pure additions/deletions: `N/A | [---] | 3 [grn] | new line [grn]`

### Examples:
```typescript
// Uncommitted modification (blue marker)
"1 | old text [red] | 1 [blu] | new text [grn]"

// Uncommitted deletion (red marker, no new content)
"2 | deleted text [red] | N/A [red] | [---] [---]"

// Uncommitted addition (green marker, no old content)
"N/A | [---] [---] | 3 [grn] | added text [grn]"

// No changes (no marker)
"1 | same text [gry] | 1 | same text [gry]"
```

## 🏗️ File Structure

```
tests/behavioral/
├── README.md                    # This guide
├── .eslintrc.js                # Linting rules
├── basicDiffView.test.ts       # ✅ Uses visual format
├── uncommittedChangeMarkers.test.ts  # ✅ Uses visual format
├── branchComparison.test.ts    # ✅ Clean expectations
└── ...
```

## 🚨 Emergency Debugging

For TDD/debugging scenarios only, use:

```typescript
import { expectHtml } from '../helpers/safeTestHelper';

// Only for debugging - remove after fixing
expectHtml(html).debugRows();
```

## 🚨 CRITICAL: No Shortcuts Allowed!

### **The Easy Path Trap**

When tests fail, there's always a temptation to take shortcuts:

```typescript
// ❌ WRONG: Taking the easy path
test('VISUAL: should show markers', async () => {
  // Test fails with visual format, so let's just use simple assertions...
  expect(html).toContain('▼');
  expect(html).toContain('br-line-marker-deleted');
  expect(html).toContain('committedLine');
});
```

**This is WRONG!** Simple assertions don't validate:
- ✗ Correct HTML structure and ordering
- ✗ Proper line number placement
- ✗ Accurate content positioning
- ✗ Visual representation integrity

### **The Right Way: Debug and Fix**

When visual tests fail, **debug the actual HTML output**:

```typescript
// ✅ CORRECT: Debug to understand the real output
test('DEBUG: capture actual HTML structure', async () => {
  const { html } = await testExtensionBehavior(testRepo.getWorkspaceRoot());
  console.log('=== ACTUAL HTML ===');
  console.log(html);
  console.log('=== END HTML ===');

  // Then fix the expected visual format to match reality
});
```

### **Key Debugging Steps**

1. **Capture actual HTML**: Create debug tests to see what the extension really produces
2. **Analyze the structure**: Count rows, check line numbers, verify content
3. **Update expectations**: Match the visual format to the actual HTML structure
4. **Validate thoroughly**: Ensure the test represents the real user experience

### **Real Example: Mixed Committed/Uncommitted Changes**

```typescript
// ❌ WRONG: Expected format (didn't match reality)
expected: dedent(`
  1 | line1 [gry] | 1 | line1 [gry]
  2 | line2 [gry] | ▼2 [red] | line2 [gry]
  4 | committedLine [gry] | 3 | committedLine [gry]  // Wrong! Missing row
`)

// ✅ CORRECT: Actual format (matches real HTML)
expected: dedent(`
  1 | line1 [gry] | 1 | line1 [gry]
  2 | line2 [gry] | ▼2 [red] | line2 [gry]
  3 | line3 [red] | 3 | committedLine [grn]  // Shows the modification correctly
`)
```

### **Why This Matters**

Visual diff tests validate the **actual user experience**:
- Users see the HTML table structure
- Line numbers must be correct
- Content must be in the right order
- Markers must be positioned accurately

Simple assertions can pass even when the UI is completely broken!

## 🎯 Summary

**DO:**
- ✅ Use `VisualDiffTester` for complex scenarios
- ✅ Debug actual HTML when tests fail
- ✅ Update expectations to match reality
- ✅ Write self-documenting tests
- ✅ Test behavior, not implementation

**DON'T:**
- ❌ Take shortcuts with simple assertions when visual tests fail
- ❌ Use `expectRow()`, `expectRowCount()`, `expectFileSection()`
- ❌ Write unclear, brittle tests
- ❌ Test implementation details
- ❌ Create hard-to-debug test failures

**GOLDEN RULE:** If the extension works correctly but the test fails, **the test is wrong**. Debug and fix the test expectations, don't take shortcuts!

**Remember:** Tests are documentation for future developers (including yourself). Make them clear and accurate! 🎯
