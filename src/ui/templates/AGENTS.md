# Templates Directory

> **FOR AI CODING ASSISTANTS**: This directory contains ALL HTML templates. This is the ONLY place where HTML should be defined in the entire codebase.

## Project Context

**Directory Purpose**: HTML template definitions for VSCode Branch Review extension
**Architecture**: Template-based rendering system with strict separation of HTML from logic
**Key Rule**: **NO HTML ANYWHERE ELSE** - all HTML must be in templates

## Core Principles

### ALL HTML MUST BE IN TEMPLATES
- **NEVER** write HTML anywhere else in the codebase
- **ALWAYS** create templates for new HTML structures
- **NO EXCEPTIONS** - even small HTML snippets must use templates

### Template Organization
Each template file has a specific purpose:
- **FileTemplates.ts**: File containers, headers, file-level structures
- **DiffTemplates.ts**: Diff tables, rows, hunks, diff-specific elements
- **UITemplates.ts**: Markers, empty states, loading messages, UI components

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

### Template Creation and Usage
```typescript
✅ CORRECT:
// In templates/UITemplates.ts
export const buttonTemplate = (text: string, action: string) => `
  <button class="br-button" data-action="${action}">${text}</button>
`;

// In rendering class
import { buttonTemplate } from '../templates';
const html = buttonTemplate('Save', 'click->comment#save');

❌ WRONG:
// In rendering class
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

### Template Composition
```typescript
// Break complex templates into smaller, reusable parts
const rowContentTemplate = (content: string) => `<td>${content}</td>`;

const rowTemplate = (cells: string[]) => `
  <tr class="br-diff-row">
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

1. **Determine Category**: Ask "What type of HTML structure is this?"
   - File-related → `FileTemplates.ts`
   - Diff table/row → `DiffTemplates.ts`
   - UI component/state → `UITemplates.ts`

2. **Create Template Function**:
   ```typescript
   export const myTemplate = (data: TemplateData) => `
     <div class="br-my-component">
       <h3>${data.title}</h3>
       <p>${data.content}</p>
     </div>
   `;
   ```

3. **Define TypeScript Interface** (if complex):
   ```typescript
   interface MyTemplateData {
     title: string;
     content: string;
     isActive?: boolean;
   }
   ```

4. **Use in Rendering Classes**:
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
1. Write HTML outside of templates
2. Create templates in rendering classes
3. Mix template logic with business logic
4. Forget to export new templates
5. Create overly complex templates
6. Skip TypeScript types for template parameters

## Required Practices

**ALWAYS:**
1. Create templates for ALL HTML structures
2. Use appropriate template file (File/Diff/UI)
3. Export templates from their files
4. Use TypeScript interfaces for complex data
5. Follow established naming conventions
6. Keep templates focused and reusable

## Checklist for New Templates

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
