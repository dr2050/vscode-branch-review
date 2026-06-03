# AGENTS.md

> **FOR AI CODING ASSISTANTS**: This is your comprehensive guide to working with this VSCode extension codebase safely and effectively.

## 🚨 **CRITICAL: READ THIS FIRST**

This codebase has **AI safeguarding systems** to prevent architectural degradation. You **MUST** follow these guidelines strictly.

## 📋 **PROJECT OVERVIEW**

**Project Type**: VSCode Extension for Git Branch Review
**Language**: TypeScript
**Architecture**: Service-oriented with template-based UI
**Testing**: Behavioral tests (90) + Stimulus tests (27) = 117 total

## 🏗️ **CORE ARCHITECTURAL PRINCIPLES**

### **1. Code Reusability is PARAMOUNT**
- **ALWAYS scan the entire codebase FIRST** before creating new functionality
- **NEVER duplicate existing code** - reuse and extend instead
- **MANDATORY**: Use `codebase_search` to find existing implementations
- **Look for similar patterns** in services, templates, and UI components
- **Extend existing classes** rather than creating new ones when possible
- **Compose existing functions** rather than rewriting logic

### **2. Single Responsibility Principle**
- Each class does ONE thing well
- Break large classes into focused, cohesive smaller classes
- "Simple" means "simple to understand", not fewer lines of code

### **3. Template System is MANDATORY**
- **ALL HTML must be in templates** (`src/ui/templates/`)
- **NEVER write inline HTML** in rendering classes
- Use `FileTemplates.ts`, `DiffTemplates.ts`, or `UITemplates.ts`
- **REUSE existing templates** before creating new ones

### **4. Service Factory Pattern**
- **NEVER create services with `new`**
- **ALWAYS use `ServiceFactory.createServices()`**
- Add new services to the factory, don't create them manually
- **CHECK existing services** before creating new ones

### **5. Manager Pattern for Complex Components**
- Break complex UI components into specialized managers
- Each manager handles one specific concern (lifecycle, state, loading, etc.)
- **REUSE existing managers** when functionality overlaps

## 🚫 **ABSOLUTE PROHIBITIONS**

### **NEVER:**
1. **Create new functionality without scanning codebase first** - ALWAYS search for existing implementations
2. **Duplicate existing code** - Reuse and extend instead of reinventing
3. **Write HTML outside of templates** - Use template system ALWAYS
4. **Create services manually** - Use ServiceFactory ALWAYS
5. **Create "god classes"** - Break into focused, single-responsibility classes
6. **Skip TDD** - Write tests FIRST, then implement
7. **Ignore directory-specific AGENTS.md** - Read them before making changes
8. **Mix concerns** - Keep classes focused on one responsibility

## ✅ **REQUIRED PATTERNS**

### **Service Creation**
```typescript
✅ CORRECT:
const services = ServiceFactory.createServices(context);

❌ WRONG:
const service = new SomeService();
```

### **HTML Generation**
```typescript
✅ CORRECT:
import { buttonTemplate } from '../templates';
return buttonTemplate('Save', 'click->save');

❌ WRONG:
return `<button>Save</button>`;
```

### **Class Structure**
```typescript
✅ CORRECT: Focused, single responsibility
class GitBranchManager {
  // Only branch operations
}

❌ WRONG: Multiple responsibilities
class GitService {
  // Branches, status, diffs, commits, etc.
}
```

## 🔄 **MANDATORY WORKFLOW**

### **Before Making ANY Changes:**

1. **🔍 SCAN CODEBASE FOR EXISTING CODE (MANDATORY)**
   - **Use `codebase_search` to find similar functionality**
   - **Search for existing services, templates, and components**
   - **Look for patterns you can reuse or extend**
   - **Check if functionality already exists in different form**
   - **NEVER start coding without this step**

2. **📖 Read Directory-Specific Guides**
   - `src/services/AGENTS.md` - Service layer rules
   - `src/ui/AGENTS.md` - UI component rules
   - `src/ui/templates/AGENTS.md` - Template system rules

3. **♻️ Reuse and Extend Existing Code**
   - **Extend existing classes** rather than creating new ones
   - **Compose existing functions** rather than rewriting
   - **Reuse existing templates** and modify if needed
   - **Build on existing patterns** and services

4. **🧪 Follow TDD (Test-Driven Development)**
   - Write failing test FIRST
   - Implement minimal code to make test pass
   - Refactor while keeping tests green

5. **✅ Run Tests**
   - `npm test` must pass before and after changes
   - 90 behavioral tests + 27 Stimulus tests must all pass

## 🧪 **TESTING REQUIREMENTS**

### **TDD Pattern (Test-Driven Development)**
```typescript
// 1. RED: Write failing test first
describe('GitBranchManager', () => {
  test('should get current branch name', async () => {
    const gitBranchManager = new GitBranchManager();
    const currentBranch = await gitBranchManager.getCurrentBranch();
    expect(currentBranch).toBe('main');
  });
});

// 2. GREEN: Implement minimal code to make test pass
// 3. REFACTOR: Improve implementation while keeping test green
```

### **Behavioral Test Pattern**
```typescript
// ✅ CORRECT: Test behavior, not implementation
test('should display empty message when no diff exists', async () => {
  const emptyDiff: FileDiff[] = [];
  const html = await testExtensionBehavior('main', 'feature-branch', emptyDiff);

  expect(html).toContain('No differences found');
  expect(html).toContain('br-empty-diff');
});
```

## 📁 **PROJECT STRUCTURE**

```
src/
├── services/              # Business logic services
│   ├── comments/          # Comment-related services
│   ├── git/              # Git operations
│   ├── diff/             # Diff processing
│   └── factories/        # Service factories
├── ui/                   # UI components
│   ├── managers/         # Component managers
│   ├── messageHandlers/  # Message handling
│   ├── rendering/        # Rendering components
│   └── templates/        # HTML templates (MANDATORY)
├── shared/              # Cross-cutting concerns
└── webview/             # Frontend Stimulus controllers
```

## 🎨 **TEMPLATE SYSTEM**

### **Template Creation**
```typescript
// File: src/ui/templates/UITemplates.ts
export const buttonTemplate = (text: string, action: string, disabled?: boolean) => `
  <button
    class="br-button ${disabled ? 'disabled' : ''}"
    data-action="${action}"
    ${disabled ? 'disabled' : ''}
  >
    ${text}
  </button>
`;

// Usage in rendering class:
import { buttonTemplate } from '../templates';
const html = buttonTemplate('Save', 'click->comment#save', false);
```

### **Complex Templates with Interfaces**
```typescript
interface DiffRowData {
  oldLineNum: number | null;
  newLineNum: number | null;
  content: string;
  type: 'added' | 'removed' | 'unchanged';
  hasMarker?: boolean;
  markerType?: 'added' | 'modified' | 'deleted';
}

export const diffRowTemplate = (data: DiffRowData) => `
  <tr class="br-diff-row br-line-${data.type}">
    <td class="br-old-line-num">${data.oldLineNum || ''}</td>
    <td class="br-new-line-num">
      ${data.newLineNum || ''}
      ${data.hasMarker ? `<span class="br-line-marker br-line-marker-${data.markerType}"></span>` : ''}
    </td>
    <td class="br-content">${data.content}</td>
  </tr>
`;
```

## 📨 **MESSAGE HANDLING PATTERNS**

### **Route to Focused Sub-Handlers**
```typescript
export class MessageHandler {
  private commentHandler: CommentMessageHandler;
  private diffHandler: DiffMessageHandler;

  async handleMessage(message: any): Promise<void> {
    switch (message.command) {
      case WEBVIEW_COMMANDS.ADD_COMMENT:
        await this.commentHandler.handleAddComment(message.data);
        break;
      case WEBVIEW_COMMANDS.REFRESH_DIFF:
        await this.diffHandler.handleRefreshDiff();
        break;
    }
  }
}
```

## 🚨 **ERROR HANDLING**

### **Use Centralized ErrorHandler**
```typescript
import { ErrorHandler } from '../shared';

export class CommentStorage {
  async addComment(comment: Comment): Promise<void> {
    try {
      // Implementation
    } catch (error) {
      ErrorHandler.handleError(
        error,
        ErrorHandler.createContext('CommentStorage', 'addComment', { commentId: comment.id }),
        true // Show user-facing error
      );
      throw error;
    }
  }
}
```

## 🛠️ **BUILD & TEST COMMANDS**

```bash
# Install dependencies
npm install

# Run all tests (MUST pass before any changes)
npm test

# Build extension
npm run compile

# Watch mode for development
npm run watch
```

## 🧩 **LOCAL CURSOR INSTALL WORKFLOW**

For this fork, install the local build into Cursor as `dr2050.branch-review`:

```bash
npm run compile
npx @vscode/vsce package --allow-missing-repository
cursor --install-extension ./branch-review-0.8.1.vsix --force
```

Then run `Developer: Reload Window` in Cursor.

## 📋 **PRE-CHANGE CHECKLIST**

Before making any changes:

- [ ] **SCAN CODEBASE** for existing similar functionality using `codebase_search`
- [ ] **IDENTIFY REUSABLE CODE** - services, templates, components, patterns
- [ ] **PLAN TO REUSE/EXTEND** existing code rather than creating new
- [ ] Read relevant directory-specific `AGENTS.md` files
- [ ] Understand the specific area you're working in
- [ ] Follow TDD (write test first)
- [ ] Use templates for ALL HTML
- [ ] Use ServiceFactory for services
- [ ] Ensure classes have single responsibility
- [ ] All tests pass (`npm test`)

## 📋 **POST-CHANGE CHECKLIST**

After making changes:

- [ ] **VERIFIED NO CODE DUPLICATION** - reused existing functionality where possible
- [ ] **EXTENDED EXISTING CODE** rather than creating new when appropriate
- [ ] All 117 tests pass (90 behavioral + 27 Stimulus)
- [ ] Code follows patterns in this guide
- [ ] No inline HTML outside templates
- [ ] Proper barrel exports updated (`index.ts`)
- [ ] Classes remain small and focused
- [ ] Used ServiceFactory for any new services

## 🎯 **SUCCESS METRICS**

A successful change should:
- ✅ **REUSE EXISTING CODE** wherever possible instead of duplicating
- ✅ **EXTEND EXISTING FUNCTIONALITY** rather than reinventing
- ✅ Pass all 117 tests (90 behavioral + 27 Stimulus)
- ✅ Use templates for any HTML generation
- ✅ Maintain clean architecture with single-responsibility classes
- ✅ Follow all patterns in this guide
- ✅ Have no inline HTML anywhere
- ✅ Use ServiceFactory for service creation

## 🆘 **WHEN IN DOUBT**

1. **SEARCH THE CODEBASE FIRST** - use `codebase_search` to find existing implementations
2. **Check directory-specific `AGENTS.md`** files first
3. **Look at existing similar code** for patterns to reuse
4. **Ask: "Can I extend existing code instead of creating new?"**
5. **Follow TDD** - write test first
6. **Keep classes small and focused**
7. **Use templates for ALL HTML**

## 📖 **KEY FILES TO UNDERSTAND**

### **Architecture & Patterns**
- `ARCHITECTURE.md` - Technical architecture
- `DEVELOPMENT_GUIDE.md` - Comprehensive guidelines

### **Core Services**
- `src/services/factories/ServiceFactory.ts` - Service creation
- `src/services/index.ts` - Service exports

### **UI Components**
- `src/ui/templates/` - ALL HTML templates
- `src/ui/WebviewRenderer.ts` - Main renderer
- `src/ui/ReviewPanel.ts` - Main panel

### **Testing**
- `tests/behavioral/` - Integration tests
- `tests/helpers/testHelper.ts` - Test utilities

Remember: **This codebase prioritizes maintainability and clarity. Follow the established patterns strictly!**
