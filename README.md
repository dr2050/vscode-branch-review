# Branch Review

A VS Code extension that provides a GitHub-style diff view for reviewing all changes on your branch - both committed and uncommitted - against any base branch.

![Branch Review Demo](img/example.gif)

## Features

- **Unified Diff View**: See all changes on your branch (committed + uncommitted) in one comprehensive view
- **Smart Comparison**: Shows only your branch's changes, avoiding unrelated commits from the base branch
- **Interactive Comments**: Add, edit, and delete comments on any line
- **Line Selection**: Select single lines or ranges to comment on specific code blocks
- **Search**: Find text across all file diffs with keyboard navigation (`Ctrl+F`/`Cmd+F`)
- **Smart Branch Switching**: Easily switch between different base branches with search and keyboard navigation
- **File Navigation**: Click file names to open them directly in VS Code
- **Copy File Names**: Copy file paths to clipboard with visual feedback
- **Review Export**: Generate formatted review output for sharing or documentation

## How It Works

The extension provides a **unified comparison view** that:

1. **Compares your branch** with the selected base branch (usually `main`)
2. **Shows all changes** including both committed and uncommitted changes
3. **Marks uncommitted changes** with visual indicators for clarity
4. **Provides clean diff view** focused on your branch's work

This gives you a complete picture of all the work on your branch in a simple, unified interface.

## Usage

1. **Start Review**: Press `Cmd+Shift+R` (Mac) or `Ctrl+Shift+R` (Windows/Linux)
2. **Select Base Branch**: Click the branch dropdown to compare against different branches
3. **Review All Changes**: See both committed and uncommitted changes in one unified view
4. **Add Comments**: Click the `+` button next to any line or select multiple lines
5. **Search Code**: Press `Ctrl+F` to search across all diffs
6. **Export Review**: Click "Submit Review to Chat" to generate formatted output

## Requirements

- VS Code 1.74.0+
- Git repository

## Development

For developers working on this extension:

- **[DEVELOPMENT_GUIDE.md](DEVELOPMENT_GUIDE.md)** - Comprehensive guide covering coding conventions, architectural patterns, and best practices
- **[ARCHITECTURE.md](ARCHITECTURE.md)** - Technical architecture and data flow documentation
- **[TEST_SUMMARY.md](TEST_SUMMARY.md)** - Testing approach and test organization

### Quick Start
```bash
npm install
npm test          # Run all tests
npm run compile   # Build the extension
```

## License

MIT License
