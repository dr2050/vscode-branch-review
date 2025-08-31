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
  const actorText = data.actor === 'user' ? 'You' : 'AI';
  const lineText = data.startLine === data.endLine
    ? `line ${data.startLine}`
    : `lines ${data.startLine}-${data.endLine}`;

  // Escape HTML for data attributes
  const escapeHtml = (str: string) => str.replace(/"/g, '&quot;').replace(/'/g, '&#39;');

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
