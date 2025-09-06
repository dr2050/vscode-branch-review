# Development Guide

This guide documents the coding conventions, architectural patterns, and best practices established for this VSCode extension. Following these guidelines ensures consistency, maintainability, and optimal AI assistance.

> **📖 For AI Assistants**: This guide is primarily for human developers. **AI assistants should read `AGENTS.md` first** for AI-specific guidance, then refer to this guide for detailed development patterns and conventions.

## 📁 File Organization & Naming Conventions

### File Naming Standards

**TypeScript Files:**
- **PascalCase** for single-class exports: `CommentStorage.ts`, `MessageHandler.ts`, `ReviewPanel.ts`
- **camelCase** for utility/function exports: `constants.ts`, `extension.ts`, `startReview.ts`
- **snake_case** for JavaScript files: `app_controller.js`, `base_controller.js`

**Examples:**
```
✅ Good:
- CommentStorage.ts (exports class CommentStorage)
- MessageHandler.ts (exports class MessageHandler)
- constants.ts (exports multiple constants)
- startReview.ts (exports function createStartReviewCommand)

❌ Bad:
- commentStorage.ts (should be PascalCase for class)
- MessageHandler.js (should be .ts for TypeScript)
```

### Directory Structure

**Logical Grouping by Domain:**
```
src/
├── services/
│   ├── comments/           # Comment-related functionality
│   │   ├── CommentStorage.ts
│   │   ├── CommentValidator.ts
│   │   └── index.ts        # Barrel export
│   ├── factories/          # Factory patterns
│   │   ├── ServiceFactory.ts
│   │   └── index.ts
│   ├── git/               # Git operations (subdivided)
│   │   ├── branch/
│   │   ├── status/
│   │   └── index.ts
│   ├── diff/              # Diff processing (subdivided)
│   │   ├── content/
│   │   ├── execution/
│   │   ├── parsing/
│   │   └── index.ts
│   └── constants.ts
├── ui/                    # UI components
├── commands/              # VSCode command handlers
└── diffPipeline/          # Diff processing pipeline
```

**Barrel Exports:**
- Every directory with multiple files must have an `index.ts` barrel export
- Main `src/services/index.ts` exports all services and interfaces
- Enables clean imports: `import { CommentStorage } from '../services'`

## 🏗️ Architectural Principles

### 1. Single Responsibility Principle

**Each class should have ONE clear purpose:**

```typescript
✅ Good - Focused responsibilities:
class CommentStorage {
  // Only handles comment persistence and retrieval
}

class CommentValidator {
  // Only handles comment validation and repositioning
}

❌ Bad - Mixed responsibilities:
class CommentManager {
  // Handles storage, validation, UI updates, and API calls
}
```

### 2. Cohesive Small Classes

**Prefer multiple small, focused classes over large "god classes":**

```typescript
✅ Good - Small, cohesive classes:
- GitBranchManager (branch operations only)
- GitStatusChecker (status checks only)
- GitDiffExecutor (diff execution only)

❌ Bad - God class:
- GitService (handles everything git-related)
```

### 3. Service Factory Pattern

**ALWAYS use ServiceFactory for service creation - NEVER create services with `new`:**

```typescript
✅ Good - Centralized service creation:
const services = ServiceFactory.createServices(context);

❌ Bad - Manual dependency wiring:
const gitBranchManager = new GitBranchManager();
const gitStatusChecker = new GitStatusChecker();
// ... 10 more lines of manual wiring
```

### 4. Clear Separation of Concerns

**Separate different types of logic:**
- **Storage**: Data persistence and retrieval
- **Validation**: Business logic and rules
- **Rendering**: UI generation and display
- **Processing**: Data transformation and computation

### 5. Template System Architecture

**CRITICAL: Always use the established template system for HTML generation.**

**Template Organization:**
```typescript
src/ui/templates/
├── FileTemplates.ts     # File-level templates (file headers, containers)
├── DiffTemplates.ts     # Diff-specific templates (tables, rows, hunks)
├── UITemplates.ts       # UI component templates (markers, empty states, messages)
└── index.ts            # Barrel export for all templates
```

**Template Usage Rules:**
```typescript
✅ Good - Use templates for ALL HTML generation:
import { emptyDiffTemplate, lineMarkerTemplate } from '../templates';

generateEmptyMessage(): string {
  return emptyDiffTemplate();
}

❌ Bad - Inline HTML in rendering classes:
generateEmptyMessage(): string {
  return `<div class="br-empty-diff">...</div>`;  // NEVER do this
}
```

**Why Templates Are Mandatory:**
- **Consistency**: All HTML follows the same patterns and styling
- **Maintainability**: Changes to HTML structure happen in one place
- **Testability**: Templates can be tested independently
- **Separation**: Rendering logic stays separate from HTML structure
- **Reusability**: Templates can be used across different components

**Template Categories:**
- **FileTemplates**: File containers, headers, and file-level structures
- **DiffTemplates**: Diff tables, rows, hunks, and diff-specific elements
- **UITemplates**: Markers, empty states, loading messages, and UI components

**Adding New Templates:**
1. Identify the appropriate template file (File/Diff/UI)
2. Add the template function with proper TypeScript types
3. Export it from the template file (already handled by barrel export)
4. Import and use in rendering classes
5. **Never** write inline HTML in rendering classes

## 🧪 Testing Philosophy

### Test-Driven Development (TDD)
**CRITICAL: Always write tests BEFORE implementing new features or fixes.**

**TDD Workflow:**
1. **🔴 Red**: Write a failing test that describes the desired behavior
2. **🟢 Green**: Write the minimal code to make the test pass
3. **🔵 Refactor**: Clean up the code while keeping tests green

```typescript
// Example TDD approach for this codebase:

// 1. RED - Write failing test first
test('should handle branch dropdown state persistence after refresh', () => {
  const reviewPanel = new ReviewPanel(context, gitBranchManager, gitDiffExecutor, commentStorage, workspaceRoot);

  // User selects a branch
  await reviewPanel.loadReviewContent('main', 'feature-branch', mockDiff);

  // User clicks refresh
  await reviewPanel.handleRefreshDiff();

  // Branch selection should persist
  expect(reviewPanel.getCurrentBaseBranch()).toBe('feature-branch'); // Will fail initially
});

// 2. GREEN - Implement minimal code to make test pass
// Add currentBaseBranch tracking to ReviewPanel
// Update loadReviewContent to set currentBaseBranch
// Ensure handleRefreshDiff preserves the selection

// 3. REFACTOR - Clean up implementation
// Extract branch state management if it becomes complex
// Ensure proper error handling
```

**Why TDD is Essential:**
- **Prevents regressions** - tests catch breaking changes immediately
- **Drives better design** - writing tests first leads to more testable code
- **Documents behavior** - tests serve as living documentation
- **Builds confidence** - refactoring is safe when tests are comprehensive

### Test Structure
- **Behavioral tests** over unit tests - test what users see, not implementation details
- **Integration tests** that use real services (except VSCode API)
- **Refactor-resistant** tests that survive code changes
- Tests organized in `tests/behavioral/` with descriptive names

### Test Naming
```typescript
✅ Good:
describe('Common Ancestor Algorithm', () => {
  test('CRITICAL: only shows branch changes, not unrelated main branch changes', () => {

❌ Bad:
describe('GitService', () => {
  test('should work', () => {
```

### Mock Strategy
- **Minimal mocking** - only mock VSCode API and external dependencies
- **Use real services** in tests to catch actual integration issues
- **Avoid mocking internal classes** - test the real behavior

## 📝 Code Style Guidelines

### Import Organization
```typescript
// 1. Node.js/external libraries
import * as vscode from 'vscode';
import * as fs from 'fs';

// 2. Internal services (use barrel exports)
import { CommentStorage, GitBranchManager } from '../services';

// 3. Relative imports for same-level files
import { MessageHandler } from './MessageHandler';
```

### Class Structure
```typescript
export class ExampleClass {
  // 1. Static properties
  private static readonly CONSTANT = 'value';

  // 2. Instance properties
  private dependency: SomeService;

  // 3. Constructor
  constructor(dependency: SomeService) {
    this.dependency = dependency;
  }

  // 4. Public methods
  public doSomething(): void {
    // Implementation
  }

  // 5. Private methods
  private helperMethod(): void {
    // Implementation
  }
}
```

### Method Organization
- **Public methods first**, private methods last
- **Group related methods** together
- **Extract complex logic** into focused helper methods
- **Prefer composition** over inheritance

## 🔧 Refactoring Guidelines

### When to Extract Classes
Extract a new class when:
- A class has multiple responsibilities
- Methods operate on different data sets
- Logic can be tested independently
- Code becomes hard to understand

### When to Extract Methods
Extract a method when:
- A method is longer than ~20-30 lines
- Logic is repeated in multiple places
- Complex operations can be given descriptive names
- Conditional logic can be simplified

### Directory Organization Rules
- **Group by domain**, not by type
- **Create subdirectories** when you have 3+ related files
- **Use barrel exports** for clean imports
- **Follow existing patterns** in the codebase

## 🤖 AI Development Guidelines

### For AI Assistants Working on This Codebase

> **🚨 CRITICAL**: This codebase has AI safeguarding systems in place. Follow these rules strictly to maintain code quality.

### **AI Safeguarding System**

This codebase includes multiple layers of AI guidance:

1. **Main Guide**: `AGENTS.md` - Primary comprehensive guide for AI assistants
2. **Directory-Level Guides**: `AGENTS.md` files in key directories (`src/services/`, `src/ui/`, `src/ui/templates/`)
3. **This Development Guide**: Comprehensive rules and guidelines for human developers
4. **Architecture Documentation**: `ARCHITECTURE.md` for technical architecture details

**🔍 BEFORE MAKING CHANGES**: Always read the main `AGENTS.md` file and relevant directory-specific `AGENTS.md` files.

### **Mandatory Pre-Work Checklist**

Before making ANY changes to the codebase:

- [ ] **Read main `AGENTS.md`** file for overall project guidelines
- [ ] **Read relevant directory-specific `AGENTS.md`** files for the areas you're working in
- [ ] **Follow TDD workflow** as specified in AGENTS.md
- [ ] **Understand the existing architecture** before making changes

### **Always:**
- **Write tests FIRST** before implementing new features (TDD approach)
- **Use templates for ALL HTML generation** - never write inline HTML in rendering classes
- **Read AGENTS.md guidance** before making changes to unfamiliar code
- **Follow established patterns** from existing codebase examples
- **Use ServiceFactory for service creation** - never create services with `new`
- Run `npm test` after any changes to ensure no regressions
- Follow the established naming conventions
- Use barrel exports from `src/services/index.ts`
- Create focused, single-responsibility classes
- Update imports when moving/renaming files
- Maintain existing architectural patterns

### **Never:**
- **Ignore AGENTS.md guidance** - always read main and directory-specific AGENTS.md files
- Implement features without writing tests first
- **Write inline HTML in rendering classes** - always use the template system
- Create "god classes" that handle multiple concerns
- Mix different types of logic in the same class
- Skip running tests after refactoring
- Break existing import patterns
- Modify tests unless specifically requested
- **Create services without using ServiceFactory**
- **Skip the template system** for HTML generation

**When Refactoring:**
1. **Identify the concern** - what is this code responsible for?
2. **Check for mixed responsibilities** - does it do multiple things?
3. **Extract focused classes** - create classes with single, clear purposes
4. **Organize logically** - group related functionality in directories
5. **Update imports** - ensure all references are updated
6. **Test thoroughly** - run full test suite to catch regressions
7. **Follow AGENTS.md patterns** - maintain architectural consistency

**When Adding Features:**
1. **Write failing tests first** - describe the desired behavior before coding (TDD Red phase)
2. **Follow existing patterns** - look at similar functionality in the codebase
3. **Use the ServiceFactory** - for service instantiation (never use `new`)
4. **Create focused classes** - avoid adding to existing large classes
5. **Follow TDD cycle** - Red → Green → Refactor
6. **Use template system** - for ALL HTML generation
7. **Add comprehensive tests** - behavioral tests that cover user scenarios
8. **Update documentation** - keep this guide and AGENTS.md current

## 📚 Key Files to Understand

### AI Guidance & Architecture
- `AGENTS.md` - **PRIMARY GUIDE** for AI assistants working on this codebase
- `src/services/AGENTS.md` - Service layer specific guidance
- `src/ui/AGENTS.md` - UI component specific guidance
- `src/ui/templates/AGENTS.md` - Template system specific guidance
- `ARCHITECTURE.md` - Technical architecture and data flow
- `DEVELOPMENT_GUIDE.md` - This comprehensive development guide

### Core Architecture
- `src/extension.ts` - Main entry point (kept minimal)
- `src/services/factories/ServiceFactory.ts` - Service creation and wiring

### Service Layer
- `src/services/index.ts` - All service exports and core interfaces
- `src/services/abstractions/` - Storage abstractions for decoupling from VSCode
- `src/services/comments/` - Comment storage and validation with abstraction support
- `src/services/communication/` - Real-time UI notifications for MCP integration
- `src/services/git/` - Git operations (branch, status)
- `src/services/diff/` - Diff processing (parsing, execution, content)
- `src/services/ui/` - UI-related services (base branch reading, state management)

### UI Layer
- `src/ui/ReviewPanel.ts` - Main webview panel management
- `src/ui/WebviewRenderer.ts` - HTML generation for diff display
- `src/ui/templates/` - **ALL HTML templates** (mandatory for HTML generation)
- `src/ui/MessageHandler.ts` - Communication between extension and webview

### Frontend (Stimulus Controllers)
- `src/webview/controllers/file_tree_controller.js` - File tree sidebar navigation
- `src/webview/controllers/search_controller.js` - Enhanced search with file path support
- `src/webview/styles/_file_tree.css` - File tree sidebar styling

### Testing
- `tests/behavioral/` - Integration tests covering user scenarios (90 tests)
- `tests/stimulus/` - Frontend Stimulus controller tests (27 tests)
- `tests/` - Individual feature tests (100+ tests covering MCP, comments, git, etc.)
- `tests/helpers/testHelper.ts` - Test utilities and setup

## 🎯 Success Metrics

A well-organized codebase should have:
- **Clear file names** that indicate their purpose
- **Logical directory structure** that groups related functionality
- **Small, focused classes** with single responsibilities
- **Minimal dependencies** between unrelated components
- **Comprehensive tests** that survive refactoring (217 total: 90 behavioral + 27 Stimulus + 100 individual feature tests)
- **Consistent patterns** throughout the codebase
- **Template-based HTML generation** with no inline HTML
- **ServiceFactory usage** for all service creation
- **Storage abstraction** for decoupling from VSCode API
- **Modern MCP integration** with zero-configuration setup

Following these guidelines ensures the codebase remains maintainable, testable, and easy for both humans and AI to understand and modify.

## 📋 Quick Reference Checklist

### Before Starting Any Work:
- [ ] **Read main AGENTS.md** for overall project guidelines
- [ ] **Read directory-specific AGENTS.md** files for areas you're working in
- [ ] **Write failing test first** (TDD Red phase)
- [ ] Understand the existing patterns in similar code
- [ ] Check if functionality belongs in existing class or needs new one

### During Implementation:
- [ ] **Make test pass** with minimal code (TDD Green phase)
- [ ] **Use templates for ALL HTML** - never write inline HTML
- [ ] **Use ServiceFactory** for service creation - never use `new`
- [ ] Follow naming conventions (PascalCase for classes, camelCase for utilities)
- [ ] Use barrel exports for imports
- [ ] Keep classes focused on single responsibility

### After Implementation:
- [ ] **Refactor for clarity** (TDD Refactor phase)
- [ ] Run `npm test` to ensure no regressions
- [ ] **Verify all 217 tests pass** (90 behavioral + 27 Stimulus + 100 individual feature tests)
- [ ] Update imports if files were moved/renamed
- [ ] Ensure no inline HTML exists outside templates
- [ ] Confirm ServiceFactory usage for any new services

### File Organization:
- [ ] Group related files in logical directories
- [ ] Create `index.ts` barrel exports for directories
- [ ] Follow established directory patterns (`services/`, `ui/`, `commands/`)
- [ ] Use consistent naming across similar file types
- [ ] Place all HTML in appropriate template files (`src/ui/templates/`)
