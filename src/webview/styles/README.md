# CSS Architecture Guide

## 📦 Build Process

**IMPORTANT**: There is NO source `webview.css` file. The final `webview.css` is **generated** by concatenating all modular CSS files during build:

```bash
# Build script combines all modular files:
cat _base.css _header.css _buttons.css _diff.css _comments.css _search.css _prism.css _utilities.css > out/webview/webview.css
```

The generated file is what gets loaded by the webview. **Never edit the generated file directly!**

## 🚨 AI Assistant Instructions

**CRITICAL: When modifying CSS in this project, follow these rules strictly:**

1. **NEVER create a source `webview.css`** - it's generated automatically from modular files
2. **ALWAYS use the modular CSS files** in the `styles/` directory
3. **CHECK for existing styles** before adding new ones to prevent duplication
4. **Use CSS variables** from `_base.css` instead of hardcoded values
5. **Follow the file organization** described below

## File Organization

### `_base.css` - Foundation
- CSS custom properties (variables)
- Base element styles (body, html, etc.)
- Typography definitions
- Scrollbar styling
- **ADD HERE**: Global resets, CSS variables, base typography

### `_header.css` - Navigation & Header
- Header layout and styling
- Branch selector components
- Navigation elements
- Comparison display
- **ADD HERE**: Any header-related styles, navigation components

### `_buttons.css` - Interactive Elements
- All button variants (.br-btn, .br-btn-primary, etc.)
- Copy buttons
- Action buttons
- Button states (hover, active, disabled)
- **ADD HERE**: Any button-related styles, interactive elements

### `_diff.css` - Diff View Components
- File headers and info
- Diff tables (unified and split)
- Line styling and colors
- Comment buttons
- Line markers and selection
- Hunk headers
- **ADD HERE**: Diff-related styles, file display, line styling

### `_comments.css` - Comment System
- Comment containers and forms
- Comment headers and metadata
- Comment actions and buttons
- Edit forms
- Comment highlighting
- **ADD HERE**: Comment-related styles, form elements

### `_search.css` - Search Interface
- Search container and controls
- Search input styling
- Search results display
- Search highlighting
- **ADD HERE**: Search-related styles, highlighting

### `_prism.css` - Syntax Highlighting
- Code syntax highlighting tokens
- Modern theme colors
- Language-specific styling
- **ADD HERE**: Syntax highlighting, code styling

### `_utilities.css` - Utilities & States
- Loading states and animations
- Utility classes (.hidden, .text-center, etc.)
- Spacing utilities
- Error toasts
- **ADD HERE**: Utility classes, loading states, animations

## CSS Variables Reference

Use these variables instead of hardcoded values:

```css
/* Colors */
--color-text-primary: #24292e
--color-text-secondary: #656d76
--color-bg-primary: #ffffff
--color-bg-secondary: #f6f8fa
--color-border-primary: #d0d7de
--color-accent-primary: #0969da
--color-success: #1f883d
--color-danger: #cf222e

/* Diff Colors */
--color-diff-new-line-bg: #aceebb
--color-diff-old-line-bg: #ffcecb
--color-selection-bg: #fff8c5

/* Spacing */
--space-1: 4px
--space-2: 8px
--space-3: 16px
--space-4: 24px

/* Typography */
--font-family-sans: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif
--font-family-mono: ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, monospace
```

## Before Adding CSS

1. **Search existing files** for similar styles
2. **Check if CSS variables** exist for colors/spacing you need
3. **Determine the correct file** based on component type
4. **Avoid duplicating** existing class names
5. **Use consistent naming** with `.br-` prefix for components

## Common Mistakes to Avoid

❌ **DON'T**: Add styles to `webview.css`
❌ **DON'T**: Duplicate existing class names across files
❌ **DON'T**: Use hardcoded colors instead of CSS variables
❌ **DON'T**: Create new files without updating this README

✅ **DO**: Use the modular file structure
✅ **DO**: Check for existing styles first
✅ **DO**: Use CSS variables for consistency
✅ **DO**: Follow the established naming conventions

## Quick Reference

| Component Type | File | Example Classes |
|---|---|---|
| Headers/Navigation | `_header.css` | `.br-header`, `.branch-selector` |
| Buttons | `_buttons.css` | `.br-btn`, `.br-btn-primary` |
| Diff Display | `_diff.css` | `.br-file`, `.br-diff-table` |
| Comments | `_comments.css` | `.br-comment-container` |
| Search | `_search.css` | `.search-container` |
| Code Highlighting | `_prism.css` | `.token.*` |
| Utilities | `_utilities.css` | `.loading-container`, `.hidden` |
