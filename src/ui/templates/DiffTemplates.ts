// Diff-related HTML templates
// Handles diff table structure, hunk headers, and diff rows
import { SyntaxHighlighter } from '../SyntaxHighlighter';
import { WEBVIEW_EVENTS } from '../../shared';

export const diffTableTemplate = (data: { filePath: string; rows: string }) => `
<table class="br-unified-diff-table" data-controller="selection comment" data-selection-file-path-value="${data.filePath}" data-comment-file-path-value="${data.filePath}" data-action="${WEBVIEW_EVENTS.LINE_SELECTION.REQUEST}->selection#handleSelectionRequest ${WEBVIEW_EVENTS.LINE_SELECTION.CLEAR}->selection#handleClearRequest ${WEBVIEW_EVENTS.LINE_SELECTION.RESPONSE}->comment#handleSelectionResponse ${WEBVIEW_EVENTS.SELECTION.CHANGED}->comment#handleSelectionChanged ${WEBVIEW_EVENTS.COMMENTS.UPDATED_FORWARDED}->comment#handleCommentsUpdated">
  <colgroup>
    <col style="width: 1%;">
    <col style="width: 49%;">
    <col style="width: 1%;">
    <col style="width: 49%;">
  </colgroup>
  ${data.rows}
</table>`;

export const hunkHeaderTemplate = (hunkHeader: string) => `
<tr class="br-hunk-header">
  <td class="br-hunk-header-line">...</td>
  <td colspan="3" class="br-hunk-header-content">
    <span class="br-hunk-header-text">${hunkHeader}</span>
  </td>
</tr>`;

export const unchangedRowTemplate = (data: {
  filePath: string;
  oldLine: number;
  newLine: number;
  content: string;
  lineMarker?: string; // Add line marker support
}) => {
  const highlightedContent = SyntaxHighlighter.addSyntaxHighlighting(data.content, data.filePath);
  return `
<tr class="br-diff-row" data-line-id="${data.filePath}:new:${data.newLine}" data-selection-target="selectableRow">
  <td class="br-diff-line-num br-old-line-num" data-line-number="${data.oldLine}" data-action="click->selection#select">${data.oldLine}</td>
  <td class="br-diff-line-content br-old-content" data-search-target="searchableContent">
    <pre class="code-font" style="margin: 0; white-space: pre-wrap; font-family: inherit;">${highlightedContent}</pre>
  </td>
  <td class="br-diff-line-num br-new-line-num" data-line-number="${data.newLine}" data-action="click->selection#select">
    ${data.lineMarker || ''}${data.newLine}
  </td>
  <td class="br-diff-line-content br-new-content${
    data.lineMarker &&
    data.lineMarker.includes('br-line-marker-deleted') &&
    data.lineMarker.includes('br-deletion-triangle')
      ? ' br-deleted-content-above'
      : ''
  }" data-search-target="searchableContent">
    <button class="br-comment-btn" data-line-number="${data.newLine}" data-action="click->comment#addComment">+</button>
    <pre class="code-font" style="margin: 0; white-space: pre-wrap; font-family: inherit;">${highlightedContent}</pre>
  </td>
</tr>`;
};

export const changedRowTemplate = (data: {
  rowClass: string;
  lineId: string;
  oldLineNum: string;
  oldContent: string;
  newLineNum: string;
  newContent: string;
  newLineAttrs: string;
  newContentAttrs: string;
  lineMarker?: string; // Add line marker HTML
}) => `
<tr class="br-diff-row ${data.rowClass}" ${data.lineId}>
  <td class="br-diff-line-num br-old-line-num">${data.oldLineNum}</td>
  <td class="br-diff-line-content br-old-content" data-search-target="searchableContent">${data.oldContent}</td>
  <td class="br-diff-line-num br-new-line-num" ${data.newLineAttrs}>
    ${data.lineMarker || ''}${data.newLineNum}
  </td>
  <td class="br-diff-line-content br-new-content${
    data.lineMarker &&
    data.lineMarker.includes('br-line-marker-deleted') &&
    data.lineMarker.includes('br-deletion-triangle')
      ? ' br-deleted-content-above'
      : data.newContentAttrs.includes('data-has-deletion-border="true"')
        ? ' br-deleted-line-border'
        : ''
  }" data-search-target="searchableContent" ${data.newContentAttrs}>${data.newContent}</td>
</tr>`;
