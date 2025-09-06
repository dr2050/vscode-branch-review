// UI component templates
// Handles visual markers, indicators, and other UI elements

// Comment template data interface
interface CommentTemplateData {
  id: string;
  filePath: string;
  startLine: number;
  endLine: number;
  text: string;
  renderedHtml?: string;
  actor: 'user' | 'ai';
  timestamp: string;
}

// Comment display template
export const commentTemplate = (data: CommentTemplateData) => {
  const actorText = data.actor === 'user' ? 'You' : '🤖 AI';
  const lineText =
    data.startLine === data.endLine
      ? `line ${data.startLine}`
      : `lines ${data.startLine}-${data.endLine}`;

  // Escape HTML for data attributes (including newlines)
  const escapeHtml = (str: string) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
      .replace(/\n/g, '&#10;')
      .replace(/\r/g, '&#13;');

  return `
    <div class="br-comment-container" data-controller="comment"
         data-comment-comment-id-value="${escapeHtml(data.id)}"
         data-comment-file-path-value="${escapeHtml(data.filePath)}"
         data-comment-start-line-value="${data.startLine}"
         data-comment-end-line-value="${data.endLine}"
         data-comment-text-value="${escapeHtml(data.text)}">
      <div class="br-comment-header">
        <div class="br-comment-meta">
          ${actorText} commented on ${lineText}:
        </div>
        <div class="br-comment-actions">
          <button class="br-comment-action-btn" data-action="click->comment#editInline" title="Edit comment">
            <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor">
              <path d="M11.013 1.427a1.75 1.75 0 0 1 2.474 0l1.086 1.086a1.75 1.75 0 0 1 0 2.474l-8.61 8.61c-.21.21-.47.364-.756.445l-3.251.93a.75.75 0 0 1-.927-.928l.929-3.25c.081-.286.235-.547.445-.758l8.61-8.61Zm.176 4.823L9.75 4.81l-6.286 6.287a.253.253 0 0 0-.064.108l-.558 1.953 1.953-.558a.253.253 0 0 0 .108-.064Z"/>
            </svg>
          </button>
          <button class="br-comment-action-btn br-comment-action-danger" data-action="click->comment#deleteInline" title="Delete comment">
            <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor">
              <path d="M11 1.75V3h2.25a.75.75 0 0 1 0 1.5H2.75a.75.75 0 0 1 0-1.5H5V1.75C5 .784 5.784 0 6.75 0h2.5C10.216 0 11 .784 11 1.75ZM4.496 6.675l.66 6.6a.25.25 0 0 0 .249.225h5.19a.25.25 0 0 0 .249-.225l.66-6.6a.75.75 0 0 1 1.492.149l-.66 6.6A1.748 1.748 0 0 1 10.595 15h-5.19a1.748 1.748 0 0 1-1.741-1.575l-.66-6.6a.75.75 0 1 1 1.492-.149ZM6.5 1.75V3h3V1.75a.25.25 0 0 0-.25-.25h-2.5a.25.25 0 0 0-.25.25Z"/>
            </svg>
          </button>
        </div>
      </div>
      <div class="br-comment-body">
        <div class="br-comment-text">${data.renderedHtml || escapeHtml(data.text)}</div>
      </div>
    </div>
  `;
};

// Empty diff message template
export const emptyDiffTemplate = () => `
  <div class="br-empty-diff">
    <div class="br-empty-diff-icon">
      <svg width="48" height="48" viewBox="0 0 16 16" fill="currentColor" opacity="0.4">
        <path d="M8.75 1A.75.75 0 0 0 8 .25v0A.75.75 0 0 0 7.25 1v6.5H1a.75.75 0 0 0 0 1.5h6.25v6.5a.75.75 0 0 0 1.5 0V9H15a.75.75 0 0 0 0-1.5H8.75V1Z"/>
      </svg>
    </div>
    <div class="br-empty-diff-content">
      <h3>No differences found</h3>
      <p>The selected branches have no differences between them.</p>
      <p class="br-empty-diff-hint">
        This can happen when:
        <br>• The current branch has no additional commits beyond the base branch
        <br>• Both branches point to the same commit
        <br>• All changes have already been merged
      </p>
      <p class="br-empty-diff-suggestion">
        Try selecting a different base branch or make some changes to see a diff.
      </p>
    </div>
  </div>
`;

// Line marker templates for uncommitted changes
export const lineMarkerTemplate = (
  type: 'added' | 'modified' | 'deleted',
  style?: 'line' | 'triangle'
) => {
  switch (type) {
    case 'added':
      return '<span class="br-line-marker br-line-marker-added" title="🟢 Uncommitted Addition - This line was added in your working directory but not yet committed"></span>';
    case 'modified':
      return '<span class="br-line-marker br-line-marker-modified" title="🔵 Uncommitted Modification - This line was changed in your working directory but not yet committed"></span>';
    case 'deleted':
      if (style === 'triangle') {
        return '<span class="br-line-marker br-line-marker-deleted br-deletion-triangle" title="🔴 Uncommitted Deletion - Content was deleted in your working directory but not yet committed">▼</span>';
      } else {
        // Default to line style for deleted lines that existed in HEAD
        return '<span class="br-line-marker br-line-marker-deleted" title="🔴 Uncommitted Deletion - This line was deleted in your working directory but not yet committed"></span>';
      }
    default:
      return '';
  }
};

// MCP Server status indicator template
export const mcpStatusTemplate = (status: 'running' | 'stopped' | 'error', port?: number) => {
  const statusColors = {
    running: '#28a745', // Green
    stopped: '#dc3545', // Red
    error: '#ffc107', // Yellow
  };

  const statusText = {
    running: `MCP Server (Port ${port})`,
    stopped: 'MCP Server (Stopped)',
    error: 'MCP Server (Error)',
  };

  return `
    <div class="br-mcp-status" data-status="${status}">
      <div class="br-mcp-indicator" style="background-color: ${statusColors[status]}"></div>
      <span class="br-mcp-text">${statusText[status]}</span>
    </div>
  `;
};

// Dirty indicator template for uncommitted files
export const dirtyIndicatorTemplate = (uncommittedFilesCount: number) => {
  const fileText = uncommittedFilesCount === 1 ? 'file' : 'files';
  const title = `${uncommittedFilesCount} uncommitted ${fileText} • Line markers show which changes are uncommitted`;
  return `<span class="br-dirty-indicator" title="${title}">*${uncommittedFilesCount}</span>`;
};

// Branch item template for dropdown
export const branchItemTemplate = (
  branchName: string,
  isSelected: boolean = false,
  withAction: boolean = false
) => {
  const selectedClass = isSelected ? ' selected' : '';
  const actionAttributes = withAction
    ? ` data-action="click->app#chooseBranch" data-app-branch-value="${branchName}"`
    : '';
  return `<div class="branch-item${selectedClass}"${actionAttributes}>${branchName}</div>`;
};

// File tree templates for collapsible sidebar navigation
export const fileTreeTemplate = (data: {
  files: Array<{ filePath: string; addedLines: number; removedLines: number }>;
}) => `
<div class="br-file-tree-sidebar" data-controller="file-tree">
  <!-- Sidebar overlay -->
  <div class="br-file-tree-overlay" data-file-tree-target="overlay" data-action="click->file-tree#close"></div>

  <!-- Sidebar panel -->
  <div class="br-file-tree-panel" data-file-tree-target="panel">
    <div class="br-file-tree-header">
      <h3 class="br-file-tree-title">Files changed (${data.files.length})</h3>
      <button class="br-file-tree-close-btn" data-action="click->file-tree#close" title="Close file tree">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
          <path d="M3.72 3.72a.75.75 0 0 1 1.06 0L8 6.94l3.22-3.22a.75.75 0 1 1 1.06 1.06L9.06 8l3.22 3.22a.75.75 0 1 1-1.06 1.06L8 9.06l-3.22 3.22a.75.75 0 0 1-1.06-1.06L6.94 8 3.72 4.78a.75.75 0 0 1 0-1.06Z"/>
        </svg>
      </button>
    </div>
    <div class="br-file-tree-content" data-file-tree-target="content">
      ${data.files.map(file => fileTreeItemTemplate(file)).join('')}
    </div>
  </div>
</div>
`;

// File tree toggle button - to be placed in header next to refresh button
export const fileTreeToggleButtonTemplate = (fileCount: number) => `
<button class="br-btn br-file-tree-toggle-btn" data-action="click->file-tree#toggle" data-file-tree-target="toggleBtn" title="Toggle file tree">
  <svg class="br-file-tree-toggle-icon" data-file-tree-target="icon" width="16" height="16" viewBox="0 0 16 16" fill="currentColor" style="margin-right: 6px">
    <path d="M1.75 2.5a.75.75 0 0 0 0 1.5h12.5a.75.75 0 0 0 0-1.5H1.75ZM1.75 7a.75.75 0 0 0 0 1.5h12.5a.75.75 0 0 0 0-1.5H1.75ZM1.75 11.5a.75.75 0 0 0 0 1.5h12.5a.75.75 0 0 0 0-1.5H1.75Z"/>
  </svg>
  <span class="br-file-count">${fileCount}</span>
</button>
`;

export const fileTreeItemTemplate = (data: {
  filePath: string;
  addedLines: number;
  removedLines: number;
}) => `
<div class="br-file-tree-item" data-action="click->file-tree#navigateToFile" data-file-path="${data.filePath}">
  <div class="br-file-tree-item-content">
    <svg class="br-file-tree-file-icon" width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
      <path d="M2 1.75C2 .784 2.784 0 3.75 0h6.586c.464 0 .909.184 1.237.513l2.914 2.914c.329.328.513.773.513 1.237v9.586A1.75 1.75 0 0 1 13.25 16h-9.5A1.75 1.75 0 0 1 2 14.25Zm1.75-.25a.25.25 0 0 0-.25.25v12.5c0 .138.112.25.25.25h9.5a.25.25 0 0 0 .25-.25V6h-2.75A1.75 1.75 0 0 1 9 4.25V1.5Zm6.75.062V4.25c0 .138.112.25.25.25h2.688l-.011-.013-2.914-2.914-.013-.011Z"/>
    </svg>
    <span class="br-file-tree-file-name">${data.filePath}</span>
    <div class="br-file-tree-stats">
      <span class="br-added">+${data.addedLines}</span>
      <span class="br-removed">-${data.removedLines}</span>
    </div>
  </div>
</div>
`;
