# VSCode Branch Review - Critical Path Architecture

> **For Development Guidelines**: See [DEVELOPMENT_GUIDE.md](DEVELOPMENT_GUIDE.md) for coding conventions, architectural patterns, and best practices.

## Overview

This extension displays a unified diff view comparing a selected base branch to the working directory, with visual markers highlighting uncommitted changes. The core principle is to show **all changes** from the base branch while **only marking uncommitted lines** with visual indicators.

## Critical Path Flow

### 1. Diff Generation (Simplified Single-Path Approach)

The `GitDiffExecutor` handles diff generation using a streamlined approach:

#### Single Scenario: Complete Diff (Common Ancestor → Working Directory)
```
git merge-base <baseBranch> HEAD  # Find common ancestor
vscode-diff algorithm on file contents  # Use VSCode's Myers diff algorithm
```
- **Purpose**: Get the complete diff to display in the UI with accurate line markers
- **Shows**: All changes from the common ancestor to current working state
- **Algorithm**: Uses `vscode-diff` library (same as VSCode internal) for precise diff computation
- **Benefits**:
  - Single source of truth for diff data
  - Eliminates complex line matching between multiple diffs
  - Leverages VSCode's proven diff algorithm

### 2. Simplified Architecture

The architecture has been significantly simplified by removing intermediate processing layers:

#### Removed Components
- **`FileContentReader`**: Functionality inlined into `GitDiffExecutor`
- **`DiffParser`**: Manual git diff parsing replaced by `vscode-diff`
- **Complex line matching**: Eliminated by using single diff source

#### Streamlined Flow
```typescript
// Direct file content → vscode-diff → structured diff data
const oldContent = await getFileContentAtCommit(commonAncestor, filePath);
const newContent = await getWorkingDirectoryContent(filePath);
const hunks = computeDiffHunks(oldContent, newContent); // Uses vscode-diff
```

### 3. Line Marker Processing

Visual markers are applied to indicate uncommitted changes using VSCode's actual diff algorithm:

```
FileDiff[] → VSCodeLineMarkerProcessor → FileDiff[] (with lineMarker)
```

#### Input: `FileDiff[]`
- Contains diff content, line numbers, and structure from `vscode-diff`
- Represents the complete diff from common ancestor to working directory

#### Processing: `VSCodeLineMarkerProcessor`
1. **VSCodeGutterCalculator**: Uses VSCode's actual diff algorithm (`vscode-diff` library)
   - Compares HEAD vs working directory content directly
   - Uses `AdvancedLinesDiffComputer` (same as VSCode internal)
   - Produces accurate line markers that match VSCode's gutter decorations
   - **Enhanced for testing**: Now accepts workspace root parameter for test environments

2. **Marker Application**: Applies visual markers to matching diff lines
   - **Types**: Added (green), Modified (blue), Deleted (red)
   - **Matching**: Precise line number and type matching
   - **Accuracy**: Identical to VSCode's gutter behavior

#### Output: `FileDiff[]` with accurate `lineMarker` properties
- Each line may have a marker: `added`, `modified`, or `deleted`
- Only uncommitted changes receive visual markers

### 4. HTML Rendering

The `WebviewRenderer` orchestrates HTML generation by coordinating specialized rendering components:

- **DiffContentGenerator**: Creates diff-specific HTML content from FileDiff data
- **HtmlTemplateProcessor**: Handles template loading and placeholder replacement
- **WebviewUriManager**: Manages webview-safe URI generation for assets

The rendering process converts diff lines to HTML:

#### Unified Diff Table Structure
```html
<table class="br-unified-diff-table">
  <tr class="br-diff-row [br-line-added|br-line-modified|br-line-removed]">
    <td class="br-old-line-num">1</td>
    <td class="br-old-content">old content</td>
    <td class="br-new-line-num">
      1
      <span class="br-line-marker br-line-marker-[added|modified|deleted]">
        <!-- Visual marker -->
      </span>
    </td>
    <td class="br-new-content">new content</td>
  </tr>
</table>
```

#### Visual Markers
- **Green markers** (`.br-line-marker-added`): Uncommitted additions
- **Blue markers** (`.br-line-marker-modified`): Uncommitted modifications
- **Red triangles** (`.br-line-marker-deleted`): Uncommitted deletions

## Key Algorithms

### Line-Number-Based Algorithm (User's Simplified Approach)

The core algorithm uses diff hunk headers (`@@ -oldStart,oldLines +newStart,newLines @@`) to extract precise line numbers:

1. **Modification Detection**: Match removed and added lines by `oldLineNumber === newLineNumber`
2. **Deletion Placement**: Place marker on `oldLineNumber - 1` (with bounds checking)
3. **Addition Placement**: Place marker directly on the added line

### Why This Works

- **Precise**: Uses Git's own line number calculations
- **Simple**: No complex content similarity algorithms
- **Fast**: O(n) processing with minimal overhead
- **Reliable**: Works across different file types and content changes

## Data Flow Summary

```
1. User selects base branch (e.g., "main")
   ↓
2. GitDiffExecutor.generateDiffFromBranch() generates single diff:
   - Uses common ancestor to avoid unrelated base branch changes
   - Leverages vscode-diff for accurate diff computation
   - Inlines file content reading and diff parsing
   ↓
3. VSCodeLineMarkerProcessor adds visual markers:
   - VSCodeGutterCalculator identifies uncommitted changes (HEAD → working)
   - Applies markers to matching lines in the main diff
   ↓
4. WebviewRenderer.renderWebviewHtml() generates HTML with:
   - Complete diff content (common ancestor → working)
   - Visual markers only on uncommitted lines
   ↓
5. User sees unified view with proper context and markers
```

## Critical Design Decisions

### 1. Simplified Single-Source Architecture
- **Before**: Complex two-diff approach with line matching
- **After**: Single diff source with integrated line marker processing
- **Benefits**: Eliminates complexity, reduces bugs, improves maintainability

### 2. VSCode-Diff Integration
- **Decision**: Use `vscode-diff` library instead of manual git diff parsing
- **Rationale**: Leverages VSCode's proven Myers diff algorithm
- **Benefits**: More accurate, consistent with VSCode behavior, less maintenance

### 3. Inlined Component Architecture
- **Removed**: `FileContentReader` and `DiffParser` as separate classes
- **Approach**: Inline functionality directly into `GitDiffExecutor`
- **Advantage**: Simpler code paths, easier to understand and maintain

### 4. Enhanced Testing Support
- **Problem**: Line markers were disabled in test environments
- **Solution**: Added workspace root parameter threading through the pipeline
- **Result**: Comprehensive behavioral tests that catch regressions

### 5. Modern MCP Architecture (v0.8.0)
- **Before**: HTTP-based MCP server with manual configuration
- **After**: Cursor Extension API with automatic registration and stdio transport
- **Benefits**: Zero configuration, per-workspace isolation, no port conflicts

### 6. File Tree Navigation (v0.8.0)
- **Addition**: Collapsible sidebar with file tree navigation
- **Implementation**: Template-based rendering with Stimulus controller
- **Benefits**: Quick navigation, file statistics, improved UX for large diffs

### 7. Enhanced Search Capabilities (v0.8.0)
- **Before**: Code content search only
- **After**: Combined code content and file path search
- **Benefits**: Find files by name, comprehensive search coverage

## Testing Philosophy

Following the user's testing principles with comprehensive coverage:
- **Behavior-focused**: Test what users see, not implementation details
- **Refactor-resistant**: Tests survive code changes
- **Minimal mocking**: Use real implementations where possible
- **Simple assertions**: Prefer `expect(html).toContain()` over complex expectations
- **Comprehensive coverage**: 217 tests covering all features including MCP integration

### Comprehensive Test Suite Coverage
The test suite includes multiple specialized test categories:
- **Line Marker Integration Testing** (`lineMarkerIntegration.test.ts`): Ensures visual markers work correctly
- **MCP Integration Testing** (`mcpIntegration.test.ts`, `mcpCommentManagement.test.ts`): Full MCP server and AI features
- **Comment System Testing** (`commentValidation.test.ts`): Comment lifecycle and validation
- **Git Integration Testing** (`untrackedFileDetector.test.ts`): Git operations and file detection
- **UI Component Testing** (Stimulus tests): Frontend JavaScript behavior
- **Behavioral Integration Testing**: End-to-end user workflows with 90 behavioral tests

## Future Maintenance

When modifying this system:

1. **Preserve the simplified architecture**: Avoid re-introducing `FileContentReader` and `DiffParser` as separate classes
2. **Maintain vscode-diff integration**: Don't revert to manual git diff parsing
3. **Keep line marker testing enabled**: Ensure tests can verify line marker functionality
4. **Test behavior, not implementation**: Focus on what users experience
5. **Leverage VSCode's algorithms**: Continue using `vscode-diff` for consistency with VSCode

## Simplified Directory Structure (2024 Update)

The directory structure has been further simplified for better clarity and navigation:

### **Core Services (Flattened for Clarity)**
```
src/services/
├── git/                          # All git operations (flattened from nested structure)
│   ├── GitBranchManager.ts       # Branch operations only
│   ├── GitStatusChecker.ts       # Status checks only
│   ├── VSCodeGitService.ts       # Line marker service
│   ├── VSCodeGutterCalculator.ts # VSCode diff integration
│   └── index.ts                  # Barrel export
├── diff/                         # Consolidated diff processing
│   ├── GitDiffExecutor.ts        # Main diff processing (inlines FileContentReader & DiffParser)
│   ├── VSCodeLineMarkerProcessor.ts # Line marker processing (moved from diffPipeline)
│   └── index.ts                  # Barrel export
├── comments/                     # Comment management
│   ├── CommentStorage.ts         # Comment persistence
│   ├── CommentValidator.ts       # Comment validation and repositioning
│   └── index.ts                  # Barrel export
└── factories/                    # Service creation
    ├── ServiceFactory.ts         # Centralized service instantiation
    └── index.ts                  # Barrel export
```

### **UI Components (Improved Naming)**
```
src/ui/
├── ReviewPanel.ts                # Main panel orchestration
├── WebviewRenderer.ts            # HTML rendering orchestration
├── MessageHandler.ts             # Message routing
├── LoadingStateRenderer.ts       # Loading state HTML (renamed for clarity)
├── SyntaxHighlighter.ts          # Code syntax highlighting
├── managers/                     # Specialized component managers
│   ├── PanelLifecycleManager.ts  # Panel lifecycle only
│   ├── ReviewStateManager.ts     # State management with base branch persistence
│   ├── ReviewLoadingManager.ts   # Loading coordination only
│   └── index.ts                  # Barrel export
├── messageHandlers/              # Focused message handlers
│   ├── CommentMessageHandler.ts  # Comment operations only
│   ├── DiffMessageHandler.ts     # Diff operations only
│   ├── FileMessageHandler.ts     # File operations only
│   ├── ReviewMessageHandler.ts   # Review operations only
│   └── index.ts                  # Barrel export
├── rendering/                    # Specialized rendering components
│   ├── DiffContentGenerator.ts   # Diff content generation with file tree support
│   ├── HtmlTemplateProcessor.ts  # HTML template processing (renamed for clarity)
│   ├── WebviewUriManager.ts      # Webview URI management (renamed for clarity)
│   └── index.ts                  # Barrel export
└── templates/                    # HTML templates (mandatory system)
    ├── FileTemplates.ts          # File-level HTML structures
    ├── DiffTemplates.ts          # Diff-specific HTML elements
    ├── UITemplates.ts            # UI component templates with file tree support
    └── index.ts                  # Barrel export
```

### **Key Simplifications Made**

#### **1. Flattened Git Services**
- **Before**: Nested `git/branch/` and `git/status/` subdirectories
- **After**: Flat structure with all git services at `git/` level
- **Benefit**: Easier navigation, clearer organization

#### **2. Consolidated Diff Processing**
- **Before**: `diffPipeline/processors/VSCodeLineMarkerProcessor.ts` (scattered)
- **After**: `services/diff/VSCodeLineMarkerProcessor.ts` (consolidated)
- **Benefit**: All diff-related functionality in one location

#### **3. Improved Class Naming**
- **LoadingRenderer** → **LoadingStateRenderer** (more specific purpose)
- **ContentGenerator** → **DiffContentGenerator** (clarifies content type)
- **TemplateProcessor** → **HtmlTemplateProcessor** (specifies template type)
- **UriManager** → **WebviewUriManager** (clarifies URI context)

#### **4. Enhanced Method Names**
- **getDiffWithBranch()** → **generateDiffFromBranch()** (action-oriented)
- **getDiffWithMain()** → **generateDiffFromMain()** (action-oriented)
- **render()** → **renderWebviewHtml()** (specific output type)

### **Architectural Principles Maintained**

1. **Single Responsibility**: Each class has one clear, focused purpose
2. **Clean Separation**: No mixing of concerns between layers
3. **Template System**: All HTML generation uses mandatory template system
4. **Service Factory**: Centralized service creation and dependency injection
5. **Barrel Exports**: Clean import paths via index.ts files

### **Removed Complexity**
- **Eliminated directories**: `diffPipeline/`, `git/branch/`, `git/status/`
- **Consolidated functionality**: Related components now co-located
- **Clearer naming**: All classes and methods have descriptive, specific names

This simplified architecture maintains all the benefits of the previous design while being significantly easier to navigate and understand. The "simple to understand" principle is achieved through clear naming, logical grouping, and reduced directory nesting.
