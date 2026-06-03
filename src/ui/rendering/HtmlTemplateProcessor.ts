import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';

/**
 * Handles HTML template loading and placeholder replacement
 * Focused on template processing and file I/O operations
 */
export class HtmlTemplateProcessor {
  constructor(
    private context: vscode.ExtensionContext,
    private webviewAssetsPath: string = 'out/webview'
  ) {}

  /**
   * Load a file from the webview assets directory
   */
  loadFile(filename: string): string {
    const filePath = path.join(this.context.extensionPath, this.webviewAssetsPath, filename);
    try {
      return fs.readFileSync(filePath, 'utf8');
    } catch (error) {
      // Return empty string if file doesn't exist (for tests)
      return '';
    }
  }

  /**
   * Apply all template replacements to HTML
   */
  applyTemplateReplacements(
    htmlTemplate: string,
    cssContent: string,
    nonce: string,
    replacements: {
      baseBranch: string;
      currentBranch: string;
      currentBranchDisplay: string;
      branchOptions: string;
      branchesArray: string;
      commitsArray: string;
      diffStats: string;
      diffContent: string;
      changesDescription: string;
      uris: Record<string, string>;
      fileTreeButton: string;
    }
  ): string {
    let html = htmlTemplate
      .replace(/\{\{baseBranch\}\}/g, replacements.baseBranch)
      .replace(/\{\{currentBranch\}\}/g, replacements.currentBranch)
      .replace(/\{\{currentBranchDisplay\}\}/g, replacements.currentBranchDisplay)
      .replace(/\{\{branchOptions\}\}/g, replacements.branchOptions)
      .replace(/\{\{branchesArray\}\}/g, replacements.branchesArray)
      .replace(/\{\{commitsArray\}\}/g, replacements.commitsArray)
      .replace(/\{\{diffStats\}\}/g, replacements.diffStats)
      .replace(/\{\{diffContent\}\}/g, String(replacements.diffContent))
      .replace(/\{\{changesDescription\}\}/g, replacements.changesDescription)
      .replace(/\{\{fileTreeButton\}\}/g, replacements.fileTreeButton)
      .replace(/\{\{nonce\}\}/g, nonce)
      .replace(/\{\{cssPlaceholder\}\}/g, `<style>${cssContent}</style>`);

    // Replace script URIs
    Object.entries(replacements.uris).forEach(([placeholder, uri]) => {
      html = html.replace(placeholder, String(uri));
    });

    return html;
  }

  /**
   * Apply loading state styling if needed
   */
  applyLoadingState(html: string, isLoading?: boolean): string {
    if (!isLoading) return html;

    return html
      .replace(
        'style="display: none;" data-app-target="loadingState"',
        'style="display: block;" data-app-target="loadingState"'
      )
      .replace(
        'data-app-target="mainContent"',
        'style="display: none;" data-app-target="mainContent"'
      );
  }

  /**
   * Generate a random nonce for CSP
   */
  generateNonce(): string {
    let text = '';
    const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    for (let i = 0; i < 32; i++) {
      text += possible.charAt(Math.floor(Math.random() * possible.length));
    }
    return text;
  }
}
