import * as vscode from 'vscode';
import * as path from 'path';

/**
 * Handles webview URI generation and asset management
 * Focused on converting file paths to webview-safe URIs
 */
export class WebviewUriManager {
  constructor(
    private panel: vscode.WebviewPanel,
    private context: vscode.ExtensionContext
  ) {}

  /**
   * Generate webview URIs for all required assets
   */
  generateWebviewUris(): Record<string, string> {
    const files = [
      { placeholder: './stimulus.min.js', file: 'stimulus.min.js' },
      { placeholder: './app.js', file: 'app.js' },
      { placeholder: './events.js', file: 'events.js' },
    ];

    const uris: Record<string, string> = {};
    files.forEach(({ placeholder, file }) => {
      uris[placeholder] = this.panel.webview
        .asWebviewUri(
          vscode.Uri.file(path.join(this.context.extensionPath, 'out', 'webview', file))
        )
        .toString();
    });

    return uris;
  }

  /**
   * Generate a webview URI for a specific file
   */
  generateWebviewUri(filePath: string): string {
    return this.panel.webview.asWebviewUri(vscode.Uri.file(filePath)).toString();
  }

  /**
   * Generate a webview URI for a file in the webview assets directory
   */
  generateAssetUri(filename: string): string {
    const filePath = path.join(this.context.extensionPath, 'out', 'webview', filename);
    return this.generateWebviewUri(filePath);
  }
}
