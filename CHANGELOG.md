# Changelog

## [0.8.0]

### 🤖 AI-Powered Code Review
- **Zero-Configuration MCP Integration**: AI integration now works automatically with no manual setup required
- **Cursor Extension API**: Uses modern Cursor Extension API for automatic MCP server registration
- **Per-Workspace Isolation**: Each workspace gets its own dedicated MCP server instance to avoid conflicts
- **Stdio Transport**: Modern stdio-based MCP communication instead of HTTP for better reliability
- **File-Based Storage**: Workspace-specific comment storage with real-time UI synchronization
- **Smart Comments**: AI comments appear with "🤖 AI" author tag and include helpful suggestions for improvements
- **Enhanced MCP Tools**: Complete tool suite including create, edit, delete, and list comment operations
- **Real-Time Updates**: File watchers enable immediate UI updates when MCP server modifies comments
- **Automatic Registration**: Extension automatically registers and manages MCP servers without user intervention

### 🔧 Enhanced Features
- **File Tree Sidebar**: Collapsible sidebar showing all changed files with quick navigation and file statistics
- **Enhanced Search**: Search functionality now includes both code content and file paths for comprehensive navigation
- **Untracked File Detection**: Improved detection and inclusion of untracked files in diffs
- **Complete Branch View**: See all your changes including files you've created but not yet committed
- **Markdown Rendering**: Enhanced markdown processing with better syntax highlighting integration
- **Comment Validation**: Comprehensive comment validation system with content, field, and visibility validators
- **Diff Processing**: Enhanced diff processing with better statistics and performance

## [0.7.0]

### 🔄 Unified Review Mode
- **Single Comprehensive View**: Replaced dual-mode system with unified approach showing all branch changes
- **Common Ancestor Algorithm**: Uses `git merge-base` to find the right starting point for comparisons
- **Committed + Uncommitted Changes**: See all your work in one view - no more switching between modes
- **Smarter Comparisons**: Avoids showing unrelated changes from base branch that occurred after branching
- **Cleaner Interface**: Removed mode toggle complexity, streamlined user experience
- **Better User Feedback**: Clear indication of what changes are included (committed vs committed+uncommitted)

### 🎯 Algorithm Improvements
- **Merge-Base Detection**: Automatically finds common ancestor between branches
- **Working Directory Integration**: Includes uncommitted changes seamlessly with committed changes
- **Reduced Noise**: Only shows changes relevant to your branch, not base branch evolution

### 🎯 Line Marker System
- **Visual Indicators**: Added line markers to show uncommitted changes in diff view
- **Smart Consecutive Deletion Handling**: Only shows one triangle for consecutive deleted lines
- **Clean Architecture**: Refactored into modular pipeline for better maintainability

### 🏗️ Code Organization
- **Modular Structure**: Split large classes into focused, single-responsibility components
- **Service Layer**: Organized core services (git, comments, constants) into dedicated directory
- **UI Components**: Separated UI logic into specialized components (panels, renderers, handlers)
- **Pipeline Architecture**: Created extensible diff processing pipeline system

### 📚 Documentation
- **Updated README**: Clear explanation of the unified approach and how it works
- **Better Descriptions**: Improved UI text to explain what changes are being shown

## [0.6.2]

### Bug Fixes
- **Fixed Comment Submission in Working Changes Mode**: Resolved issue where comments would show as "no valid comments" when submitting in working changes mode due to diff method mismatch

## [0.6.1]

### Bug Fixes
- **Fixed Branch Selection Dropdown**: Resolved issue where branch switching would fail with "fatal: ambiguous argument 'undefined'" error
- **Improved Message Handling**: Fixed destructuring of branch selection messages in webview communication

## [0.6.0]

### New Features
- **Working Changes Mode**: Added ability to review uncommitted changes against HEAD alongside existing branch compare mode
- **Smart Mode Selection**: Automatically defaults to optimal review mode based on uncommitted changes
- **Intelligent Warnings**: Contextual warnings when using suboptimal review modes with actionable guidance
- **Empty State Messages**: Helpful guidance when no changes are available to review
- **Enhanced User Experience**: Persistent header warnings and improved mode switching feedback
## [0.5.0]

### Advanced Comment Storage System
- **Context-Based Anchoring**: Comments now track surrounding code context for intelligent repositioning
- **Smart Line Tracking**: Automatically repositions comments when code is moved or modified
- **Robust Validation**: Comments validate against actual file content with multi-status tracking
- **Legacy Migration**: Seamlessly upgrades old comment formats to new system
- **Force Push Handling**: Comments persist correctly through history rewrites when content unchanged

### Enhanced Comment Workflow
- **Streamlined Submission**: Auto-clears submitted comments without user prompts
- **WYSIWYG Principle**: What you see in UI is exactly what gets submitted
- **Advanced Filtering**: Comments scope correctly to current diff context
- **Performance Optimized**: Efficient handling of large files and unicode content

### User Interface
- **Line Selection Improvements**: Better line selection

### Developer Experience
- **Comprehensive Test Suite**: 600+ lines of automated tests covering edge cases
- **Debug Tools**: Detailed validation information for troubleshooting
- **Error Resilience**: Graceful handling of malformed data and boundary conditions

## [0.4.0]

### Major Features
- **Search**: Real-time search across all diffs with keyboard navigation (`Ctrl+F`/`Cmd+F`)
- **Clickable File Paths**: Click filenames to open files directly in VS Code
- **Copy File Names**: Copy file paths to clipboard with visual feedback

### Architecture Improvements
- **Modular CSS Architecture with Stimulus**: Complete rewrite with organized, maintainable JavaScript controllers and split styles into logical components

### User Experience
- **Visual Feedback**: Loading states, button state management, and better error handling
- **Refresh Improvements**: Loading screen during refresh with status updates
- **Quality of Life**: Disabled buttons when no comments exist, improved visual states

## [0.3.0]

### 🚀 AI Integration
- **One-click Review Submission**: Direct integration with Cursor AI chat
- **Improved Workflow**: Simplified review process with smart fallbacks

## [0.2.0]

### 🔧 Stability Improvements
- **Better Branch Persistence**: Maintains branch selection across refreshes
- **Layout Optimizations**: Full-width diff view and improved responsive design

## [0.1.0]

### 🎉 Initial Release
- **Core Review Workflow**: GitHub-style pull request review for local development
- **Interactive Diff View**: Split-view diff with syntax highlighting
- **Comment System**: Line-specific review feedback with persistence
