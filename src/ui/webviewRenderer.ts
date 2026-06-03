import * as vscode from 'vscode';
import { FileDiff, GitCommitReference } from '../services';
import { HtmlTemplateProcessor, DiffContentGenerator, WebviewUriManager } from './rendering';

export interface WebviewData {
  currentBranch: string;
  baseBranch: string;
  diff: FileDiff[];
  allBranches: string[];
  currentBranchCommits?: GitCommitReference[];
  diffStats: { added: number; removed: number };
  isLoading?: boolean;
  hasUncommittedChanges?: boolean;
  uncommittedFilesCount?: number;
  warningMessage?: string;
}

/**
 * Orchestrates the webview rendering process by coordinating specialized components
 * Focused on high-level rendering coordination rather than implementation details
 *
 * 🤖 AI GUIDANCE:
 * - This class should ONLY orchestrate - delegate actual work to specialists
 * - NEVER add HTML generation here - use templates via ContentGenerator
 * - NEVER add complex logic - keep this class thin and focused
 * - Follow the pattern: receive data → delegate to specialists → return result
 */
export class WebviewRenderer {
  private templateProcessor: HtmlTemplateProcessor;
  private contentGenerator: DiffContentGenerator;
  private uriManager: WebviewUriManager;

  constructor(
    private panel: vscode.WebviewPanel,
    private context: vscode.ExtensionContext,
    webviewAssetsPath: string = 'out/webview'
  ) {
    // Initialize specialized rendering components
    this.templateProcessor = new HtmlTemplateProcessor(context, webviewAssetsPath);
    this.contentGenerator = new DiffContentGenerator();
    this.uriManager = new WebviewUriManager(panel, context);
  }

  /**
   * Render the complete webview HTML by orchestrating all rendering components
   */
  renderWebviewHtml(data: WebviewData): string {
    const nonce = this.templateProcessor.generateNonce();
    const htmlTemplate = this.templateProcessor.loadFile('webview.html');
    const cssContent = this.templateProcessor.loadFile('webview.css');

    // Generate all dynamic content using DiffContentGenerator
    const dynamicContent = this.generateWebviewContent(data);

    // Apply all template replacements using TemplateProcessor
    let html = this.templateProcessor.applyTemplateReplacements(htmlTemplate, cssContent, nonce, {
      baseBranch: data.baseBranch,
      currentBranch: data.currentBranch,
      currentBranchDisplay: dynamicContent.currentBranchDisplay,
      branchOptions: dynamicContent.branchOptions,
      branchesArray: dynamicContent.branchesArray,
      commitsArray: dynamicContent.commitsArray,
      diffStats: dynamicContent.diffStats,
      diffContent: dynamicContent.diffContent,
      changesDescription: dynamicContent.changesDescription,
      uris: dynamicContent.uris,
      fileTreeButton: dynamicContent.fileTreeButton,
    });

    // Apply loading state if needed
    html = this.templateProcessor.applyLoadingState(html, data.isLoading);

    return html;
  }

  /**
   * Generate all dynamic content by coordinating DiffContentGenerator and WebviewUriManager
   */
  private generateWebviewContent(data: WebviewData): {
    uris: Record<string, string>;
    branchOptions: string;
    branchesArray: string;
    commitsArray: string;
    diffStats: string;
    changesDescription: string;
    currentBranchDisplay: string;
    diffContent: string;
    fileTreeButton: string;
  } {
    return {
      uris: this.uriManager.generateWebviewUris(),
      branchOptions: this.contentGenerator.generateBranchOptions(data.allBranches, data.baseBranch),
      branchesArray: JSON.stringify(data.allBranches || []).replace(/"/g, '&quot;'),
      commitsArray: JSON.stringify(data.currentBranchCommits || []).replace(/"/g, '&quot;'),
      diffStats: this.contentGenerator.generateDiffStatsHtml(data),
      changesDescription: this.contentGenerator.generateChangesDescription(
        data.hasUncommittedChanges,
        data.uncommittedFilesCount
      ),
      currentBranchDisplay: this.contentGenerator.generateCurrentBranchDisplay(
        data.currentBranch,
        data.hasUncommittedChanges,
        data.uncommittedFilesCount
      ),
      diffContent: this.contentGenerator.generateDiffHTML(data.diff),
      fileTreeButton: this.contentGenerator.generateFileTreeButton(data.diff),
    };
  }

  /**
   * Static method for calculating diff statistics (kept for backward compatibility)
   */
  static calculateDiffStats(diff: FileDiff[]): { added: number; removed: number } {
    return DiffContentGenerator.calculateDiffStats(diff);
  }
}
