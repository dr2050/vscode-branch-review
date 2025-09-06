# UI Directory

> **FOR AI CODING ASSISTANTS**: This directory contains UI components and rendering logic. Follow these rules strictly to maintain clean UI architecture.

## Project Context

**Directory Purpose**: UI components and rendering logic for VSCode Branch Review extension
**Architecture**: Manager pattern with template-based rendering
**Key Pattern**: Break complex components into specialized managers, use templates for ALL HTML

## Core Principles

### Code Reusability is PARAMOUNT
- **MANDATORY**: Scan entire codebase BEFORE creating any new UI component
- **NEVER duplicate existing UI functionality** - reuse and extend instead
- **Use `codebase_search`** to find existing components, managers, and templates
- **Check all UI directories** (`managers/`, `messageHandlers/`, `rendering/`, `templates/`)
- **Extend existing components** rather than creating new ones when possible
- **Reuse existing templates** and compose them for new layouts

### Template System is MANDATORY
- **NEVER** write inline HTML in rendering classes
- **ALWAYS** use the template system from `templates/`
- **ALL HTML** must be defined in template files
- **REUSE existing templates** before creating new ones
- **COMPOSE existing templates** to build complex layouts

### Manager Pattern for Complex Components
- Large components should be broken into specialized managers
- Each manager handles ONE specific concern
- Main components orchestrate, don't implement everything
- **REUSE existing managers** when functionality overlaps

### Message Handler Pattern
- Break message handling into focused sub-handlers
- Each handler manages ONE type of message
- Route messages to appropriate specialized handlers
- **EXTEND existing handlers** rather than creating new ones when possible

## Required Patterns

### Template Usage and Reuse
```typescript
✅ CORRECT: Reuse existing templates
import { emptyDiffTemplate, buttonTemplate } from '../templates';

generateEmptyMessage(): string {
  return emptyDiffTemplate();  // Reuse existing template
}

generateActionButton(): string {
  return buttonTemplate('Refresh', 'click->refresh');  // Reuse existing template
}

✅ CORRECT: Compose existing templates
generateComplexLayout(): string {
  const button = buttonTemplate('Save', 'click->save');
  const emptyState = emptyDiffTemplate();
  return `<div class="br-layout">${button}${emptyState}</div>`;
}

❌ WRONG: Creating inline HTML
generateEmptyMessage(): string {
  return `<div class="br-empty-diff">...</div>`;  // NEVER do this!
}

❌ WRONG: Duplicating existing template functionality
generateMyButton(): string {
  return `<button class="br-button">Save</button>`;  // buttonTemplate already exists!
}
```

### Manager Pattern
```typescript
✅ CORRECT: Break complex components into focused managers
class ReviewPanel {
  private panelManager: PanelLifecycleManager;     // Panel lifecycle only
  private stateManager: ReviewStateManager;       // State management only
  private loadingManager: ReviewLoadingManager;   // Loading states only

  constructor(context: vscode.ExtensionContext, ...) {
    this.stateManager = new ReviewStateManager();
    this.panelManager = new PanelLifecycleManager(context, ...);
    this.loadingManager = new ReviewLoadingManager(this.panelManager);
  }

  // This class just orchestrates, doesn't implement everything
  getCurrentBaseBranch(): string {
    return this.stateManager.getCurrentBaseBranch();
  }
}

❌ WRONG: God class handling everything
class ReviewPanel {
  // 500+ lines handling panel, state, loading, rendering, etc.
}
```

### Message Handler Routing
```typescript
✅ CORRECT: Route to focused sub-handlers
class MessageHandler {
  private commentHandler: CommentMessageHandler;
  private diffHandler: DiffMessageHandler;
  private fileHandler: FileMessageHandler;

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

❌ WRONG: Giant switch statement handling all message types
class MessageHandler {
  // Hundreds of lines with all logic inline
}
```

## Directory Structure

```
ui/
├── managers/          # Specialized managers for complex components
├── messageHandlers/   # Message handling (subdivided by concern)
├── rendering/         # Rendering components (subdivided by responsibility)
├── templates/         # HTML templates (subdivided by type)
└── [Component].ts     # Main UI components
```

## Template System Rules

### Template Categories
- **FileTemplates.ts**: File containers, headers, file-level structures
- **DiffTemplates.ts**: Diff tables, rows, hunks, diff-specific elements
- **UITemplates.ts**: Markers, empty states, loading messages, UI components

### Adding New Templates
1. Identify correct template file (File/Diff/UI)
2. Add template function with proper TypeScript types
3. Export from template file (barrel export handles this)
4. Import and use in rendering classes
5. **NEVER** write inline HTML

## Rendering Architecture

### Rendering Separation
- **WebviewRenderer**: Orchestrates rendering, delegates to specialists
- **TemplateProcessor**: Handles template loading and replacements
- **ContentGenerator**: Generates dynamic content from data
- **UriManager**: Manages webview asset URIs

### Rendering Flow
```
Data → ContentGenerator → Templates → TemplateProcessor → WebviewRenderer → HTML
```

## Workflow

### Adding New UI Components

1. **🔍 SCAN CODEBASE FIRST (MANDATORY)**:
   - **Use `codebase_search`** to find existing components with similar functionality
   - **Search all UI directories**: `managers/`, `messageHandlers/`, `rendering/`, `templates/`
   - **Check existing templates** for reusable HTML structures
   - **Look for similar patterns** in existing component implementations
   - **NEVER proceed without this step**

2. **♻️ Evaluate Reuse Options**:
   - **Can you extend an existing component** instead of creating new?
   - **Can you reuse existing templates** and compose them?
   - **Can you add methods to existing manager** while maintaining single responsibility?
   - **Can you extend existing message handler** for new message types?
   - **Only create new component if truly needed**

3. **Determine Component Type**:
   - **Panel/Container**: Main UI component (e.g., `ReviewPanel`)
   - **Renderer**: Converts data to HTML (e.g., `WebviewRenderer`)
   - **Manager**: Handles specific concern (e.g., `PanelLifecycleManager`)
   - **Handler**: Processes messages/events (e.g., `CommentMessageHandler`)

4. **Choose Directory**:
   - Main components → `ui/[Component].ts`
   - Managers → `ui/managers/`
   - Message handlers → `ui/messageHandlers/`
   - Rendering logic → `ui/rendering/`
   - Templates → `ui/templates/`

5. **Follow Patterns**: Use existing components as templates, break complex components into managers

## Prohibited Practices

**NEVER:**
1. **Create new UI components without scanning codebase first** - ALWAYS search for existing functionality
2. **Duplicate existing UI functionality** - reuse and extend instead
3. **Create new templates when existing ones can be reused** - compose existing templates
4. Write inline HTML in rendering classes
5. Create "god components" that handle everything
6. Mix rendering logic with business logic
7. Skip the template system
8. Create circular dependencies between UI components
9. Handle multiple message types in one handler

## Required Practices

**ALWAYS:**
1. **SCAN CODEBASE** using `codebase_search` before creating new UI components
2. **REUSE AND EXTEND** existing components, managers, and templates
3. **COMPOSE EXISTING TEMPLATES** rather than creating new ones
4. Use templates for ALL HTML generation
5. Break complex components into managers
6. Write tests FIRST (TDD approach)
7. Follow the established patterns
8. Keep components focused and small
9. Update barrel exports (`index.ts`)

## Checklist for New UI Components

- [ ] **SCANNED CODEBASE** for existing similar functionality using `codebase_search`
- [ ] **EVALUATED REUSE OPTIONS** - extending existing components vs creating new
- [ ] **VERIFIED NO DUPLICATION** - not reinventing existing UI functionality
- [ ] **REUSED EXISTING TEMPLATES** where possible instead of creating new ones
- [ ] Component has single, clear responsibility
- [ ] Uses template system (no inline HTML)
- [ ] Placed in correct directory
- [ ] Follows established patterns
- [ ] Has comprehensive tests
- [ ] Updated barrel exports
- [ ] No circular dependencies
- [ ] Proper TypeScript types

## Examples

### Good Component Structure
```typescript
// src/ui/managers/ReviewStateManager.ts
export class ReviewStateManager {
  // Single responsibility: manage review state only

  getCurrentDiff(): FileDiff[] {
    return this.currentDiff;
  }

  setCurrentDiff(diff: FileDiff[]): void {
    this.currentDiff = diff;
  }
}
```

### Good Template Usage
```typescript
// src/ui/rendering/ContentGenerator.ts
import { emptyDiffTemplate } from '../templates';

export class ContentGenerator {
  generateEmptyDiffMessage(): string {
    return emptyDiffTemplate();  // Use template, not inline HTML
  }
}
```

### Good Message Handler
```typescript
// src/ui/messageHandlers/CommentMessageHandler.ts
export class CommentMessageHandler {
  // Single responsibility: handle comment messages only

  async handleAddComment(data: any): Promise<void> {
    // Implementation
  }

  async handleUpdateComment(data: any): Promise<void> {
    // Implementation
  }
}
```

## Key Files

### Main Components
- `src/ui/ReviewPanel.ts` - Main review panel component
- `src/ui/WebviewRenderer.ts` - Main webview renderer

### Specialized Areas
- `src/ui/managers/` - Component lifecycle and state managers
- `src/ui/messageHandlers/` - Message processing handlers
- `src/ui/rendering/` - Content generation and rendering logic
- `src/ui/templates/` - ALL HTML templates

Remember: **UI components should orchestrate, not implement everything themselves!**
