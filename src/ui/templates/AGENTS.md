# Templates Directory

> **FOR AI CODING ASSISTANTS**: This directory contains ALL HTML templates. This is the ONLY place where HTML should be defined in the entire codebase.

## Project Context

**Directory Purpose**: HTML template definitions for VSCode Branch Review extension
**Architecture**: Template-based rendering system with strict separation of HTML from logic
**Key Rule**: **NO HTML ANYWHERE ELSE** - all HTML must be in templates

## Core Principles

### Template Reusability is CRITICAL
- **MANDATORY**: Scan existing templates BEFORE creating any new template
- **NEVER duplicate existing template functionality** - reuse and compose instead
- **Use `codebase_search`** to find existing templates with similar structure
- **COMPOSE existing templates** to build complex layouts
- **EXTEND existing templates** with additional parameters when needed
- **Only create new templates when truly unique functionality is required**

### ALL HTML MUST BE IN TEMPLATES
- **NEVER** write HTML anywhere else in the codebase
- **ALWAYS** create templates for new HTML structures
- **NO EXCEPTIONS** - even small HTML snippets must use templates
- **REUSE existing templates** before creating new ones

### Template Organization
Each template file has a specific purpose:
- **FileTemplates.ts**: File containers, headers, file-level structures
- **DiffTemplates.ts**: Diff tables, rows, hunks, diff-specific elements
- **UITemplates.ts**: Markers, empty states, loading messages, UI components
- **SCAN ALL FILES** before adding new templates to find reusable ones

### Template Function Pattern
Always use this consistent pattern for template functions:
```typescript
export const templateName = (params: { key: type }) => `
  <element class="br-class">
    ${params.key}
  </element>
`;
```

## Required Patterns

### Template Reuse and Composition
```typescript
✅ CORRECT: Reuse existing templates
// In templates/UITemplates.ts
export const buttonTemplate = (text: string, action: string) => `
  <button class="br-button" data-action="${action}">${text}</button>
`;

// In rendering class - REUSE existing template
import { buttonTemplate } from '../templates';
const html = buttonTemplate('Save', 'click->comment#save');

✅ CORRECT: Compose existing templates
import { buttonTemplate, emptyDiffTemplate } from '../templates';

const complexLayout = () => `
  <div class="br-layout">
    ${buttonTemplate('Refresh', 'click->refresh')}
    ${emptyDiffTemplate()}
  </div>
`;

✅ CORRECT: Extend existing templates with new parameters
export const enhancedButtonTemplate = (text: string, action: string, disabled = false) => `
  <button
    class="br-button ${disabled ? 'disabled' : ''}"
    data-action="${action}"
    ${disabled ? 'disabled' : ''}
  >
    ${text}
  </button>
`;

❌ WRONG: Creating duplicate functionality
// buttonTemplate already exists!
export const myButtonTemplate = (text: string) => `
  <button class="br-button">${text}</button>
`;

❌ WRONG: Inline HTML in rendering class
const html = `<button class="br-button">Save</button>`;  // NEVER!
```

### Complex Templates with TypeScript Interfaces
```typescript
// Define interface for complex template data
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

### Template Composition and Reuse Patterns
```typescript
// ✅ CORRECT: Break complex templates into smaller, reusable parts
const rowContentTemplate = (content: string) => `<td>${content}</td>`;

const rowTemplate = (cells: string[]) => `
  <tr class="br-diff-row">
    ${cells.map(cell => rowContentTemplate(cell)).join('')}
  </tr>
`;

// ✅ CORRECT: Compose existing templates for complex layouts
const diffSectionTemplate = (title: string, rows: string[]) => `
  <div class="br-diff-section">
    <h3>${title}</h3>
    <table class="br-diff-table">
      ${rows.map(row => rowTemplate([row])).join('')}
    </table>
  </div>
`;

// ✅ CORRECT: Reuse and extend existing templates
const enhancedRowTemplate = (cells: string[], isHighlighted = false) => `
  <tr class="br-diff-row ${isHighlighted ? 'br-highlighted' : ''}">
    ${cells.map(cell => rowContentTemplate(cell)).join('')}
  </tr>
`;
```

## Template Categories

### FileTemplates.ts - File-Level Structures
Examples of what belongs here:
- `fileDiffTemplate()` - Complete file diff container
- `fileHeaderTemplate()` - File header with name/stats
- `fileSectionTemplate()` - File section wrapper

### DiffTemplates.ts - Diff-Specific Elements
Examples of what belongs here:
- `diffTableTemplate()` - Diff table structure
- `hunkHeaderTemplate()` - Hunk header (@@ ... @@)
- `unchangedRowTemplate()` - Unchanged diff row
- `changedRowTemplate()` - Changed diff row

### UITemplates.ts - UI Components & States
Examples of what belongs here:
- `emptyDiffTemplate()` - Empty state message
- `lineMarkerTemplate()` - Line markers for uncommitted changes
- `loadingTemplate()` - Loading states
- `errorTemplate()` - Error messages
- `buttonTemplate()` - Buttons and controls

## Workflow

### Adding New Templates

1. **🔍 SCAN EXISTING TEMPLATES FIRST (MANDATORY)**:
   - **Use `codebase_search`** to find existing templates with similar structure
   - **Search all template files**: `FileTemplates.ts`, `DiffTemplates.ts`, `UITemplates.ts`
   - **Look for reusable components** that can be composed or extended
   - **Check for similar HTML patterns** that already exist
   - **NEVER proceed without this step**

2. **♻️ Evaluate Reuse Options**:
   - **Can you reuse an existing template** with different parameters?
   - **Can you compose existing templates** to achieve the desired layout?
   - **Can you extend an existing template** with additional optional parameters?
   - **Only create new template if truly unique functionality is required**

3. **Determine Category**: Ask "What type of HTML structure is this?"
   - File-related → `FileTemplates.ts`
   - Diff table/row → `DiffTemplates.ts`
   - UI component/state → `UITemplates.ts`

4. **Create Template Function** (only if reuse is not possible):
   ```typescript
   export const myTemplate = (data: TemplateData) => `
     <div class="br-my-component">
       <h3>${data.title}</h3>
       <p>${data.content}</p>
     </div>
   `;
   ```

5. **Define TypeScript Interface** (if complex):
   ```typescript
   interface MyTemplateData {
     title: string;
     content: string;
     isActive?: boolean;
   }
   ```

6. **Use in Rendering Classes**:
   ```typescript
   // In rendering class
   import { myTemplate } from '../templates';

   generateMyComponent(): string {
     return myTemplate({
       title: 'Component Title',
       content: 'Component content',
       isActive: true
     });
   }
   ```

## Best Practices

### CSS Class Naming
- Always use `br-` prefix for extension classes
- Use semantic class names: `br-diff-row`, `br-line-marker`
- Avoid styling in templates - use CSS classes

### Data Binding
- Use TypeScript interfaces for complex template data
- Validate required parameters
- Provide sensible defaults for optional parameters

### Security
- Be careful with user-provided content
- Escape HTML when necessary
- Use template literals safely

## Prohibited Practices

**NEVER:**
1. **Create new templates without scanning existing ones first** - ALWAYS search for reusable templates
2. **Duplicate existing template functionality** - reuse and compose instead
3. **Create new templates when existing ones can be extended** - add parameters to existing templates
4. Write HTML outside of templates
5. Create templates in rendering classes
6. Mix template logic with business logic
7. Forget to export new templates
8. Create overly complex templates
9. Skip TypeScript types for template parameters

## Required Practices

**ALWAYS:**
1. **SCAN EXISTING TEMPLATES** using `codebase_search` before creating new ones
2. **REUSE AND COMPOSE** existing templates whenever possible
3. **EXTEND EXISTING TEMPLATES** with additional parameters when needed
4. Create templates for ALL HTML structures
5. Use appropriate template file (File/Diff/UI)
6. Export templates from their files
7. Use TypeScript interfaces for complex data
8. Follow established naming conventions
9. Keep templates focused and reusable

## Checklist for New Templates

- [ ] **SCANNED EXISTING TEMPLATES** for similar functionality using `codebase_search`
- [ ] **EVALUATED REUSE OPTIONS** - composing/extending existing templates vs creating new
- [ ] **VERIFIED NO DUPLICATION** - not recreating existing template functionality
- [ ] **ATTEMPTED COMPOSITION** - tried combining existing templates first
- [ ] Template placed in correct file (File/Diff/UI)
- [ ] Uses proper naming convention
- [ ] Has TypeScript interface (if complex)
- [ ] Exported from template file
- [ ] Used in rendering class (not inline HTML)
- [ ] Follows CSS class naming (`br-` prefix)
- [ ] Handles optional parameters gracefully
- [ ] No business logic in template

## Examples

### Simple Template
```typescript
// src/ui/templates/UITemplates.ts
export const buttonTemplate = (text: string, action: string) => `
  <button class="br-button" data-action="${action}">
    ${text}
  </button>
`;
```

### Complex Template with Interface
```typescript
// src/ui/templates/DiffTemplates.ts
interface DiffRowData {
  oldLineNum: number | null;
  newLineNum: number | null;
  content: string;
  type: 'added' | 'removed' | 'unchanged';
  hasMarker?: boolean;
}

export const diffRowTemplate = (data: DiffRowData) => `
  <tr class="br-diff-row br-line-${data.type}">
    <td class="br-old-line-num">${data.oldLineNum || ''}</td>
    <td class="br-new-line-num">
      ${data.newLineNum || ''}
      ${data.hasMarker ? '<span class="br-line-marker"></span>' : ''}
    </td>
    <td class="br-content">${data.content}</td>
  </tr>
`;
```

### Template Usage in Rendering Class
```typescript
// src/ui/rendering/ContentGenerator.ts
import { diffRowTemplate } from '../templates';

generateDiffRow(line: DiffLine): string {
  return diffRowTemplate({
    oldLineNum: line.oldLineNumber,
    newLineNum: line.newLineNumber,
    content: line.content,
    type: line.type,
    hasMarker: line.isUncommitted
  });
}
```

## Key Files

### Template Files
- `src/ui/templates/FileTemplates.ts` - File-level HTML structures
- `src/ui/templates/DiffTemplates.ts` - Diff table and row templates
- `src/ui/templates/UITemplates.ts` - UI components and state templates
- `src/ui/templates/index.ts` - Barrel exports for all templates

### Usage Examples
- Look at existing rendering classes in `src/ui/rendering/` for template usage patterns
- Follow the import and usage patterns established in `ContentGenerator.ts`

Remember: **Templates are the ONLY place for HTML - no exceptions!**
