// File-related HTML templates
// Handles file headers, stats, and file-level UI components

export const fileDiffTemplate = (data: {
  filePath: string;
  addedLines: number;
  removedLines: number;
  tableContent: string;
}) => `
<div class="br-file">
  <div class="br-file-header">
    <div class="br-file-info" data-controller="file" data-file-file-path-value="${data.filePath}">
      <span class="br-file-path clickable" data-action="click->file#open" data-search-target="searchableContent">${data.filePath}</span>
      <button class="br-copy-btn" data-action="click->file#copy" title="Copy file name to clipboard">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
          <path d="M0 6.75C0 5.784.784 5 1.75 5h1.5a.75.75 0 0 1 0 1.5h-1.5a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-1.5a.75.75 0 0 1 1.5 0v1.5A1.75 1.75 0 0 1 9.25 16h-7.5A1.75 1.75 0 0 1 0 14.25Z"></path>
          <path d="M5 1.75C5 .784 5.784 0 6.75 0h7.5C15.216 0 16 .784 16 1.75v7.5A1.75 1.75 0 0 1 14.25 11h-7.5A1.75 1.75 0 0 1 5 9.25Zm1.75-.25a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-7.5a.25.25 0 0 0-.25-.25Z"></path>
        </svg>
      </button>
    </div>
    <div class="br-file-stats">
      <span class="br-added">+${data.addedLines}</span>
      <span class="br-removed">-${data.removedLines}</span>
    </div>
  </div>
  <div class="split-view">
    ${data.tableContent}
  </div>
</div>`;
