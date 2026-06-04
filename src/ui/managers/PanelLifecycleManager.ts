import * as vscode from 'vscode';
import { WEBVIEW_COMMANDS } from '../../services/constants';

/**
 * Manages VSCode webview panel lifecycle - creation, disposal, and basic communication
 * Separated from ReviewPanel for single responsibility
 */
export class PanelLifecycleManager {
  private panel: vscode.WebviewPanel | undefined;

  constructor(
    private context: vscode.ExtensionContext,
    private messageHandler: (message: any) => Promise<void>
  ) {}

  createPanel(): vscode.WebviewPanel {
    if (this.panel) {
      this.panel.dispose();
    }

    this.panel = vscode.window.createWebviewPanel(
      'branchReview',
      'Branch Review',
      vscode.ViewColumn.One,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [vscode.Uri.joinPath(this.context.extensionUri, 'out', 'webview')],
      }
    );

    this.panel.onDidDispose(
      () => {
        this.panel = undefined;
      },
      undefined,
      this.context.subscriptions
    );

    // Set up message handling
    this.panel.webview.onDidReceiveMessage(
      async message => {
        await this.messageHandler(message);
      },
      undefined,
      this.context.subscriptions
    );

    return this.panel;
  }

  getPanel(): vscode.WebviewPanel | undefined {
    return this.panel;
  }

  dispose(): void {
    if (this.panel) {
      this.panel.dispose();
      this.panel = undefined;
    }
  }

  postMessage(message: any): void {
    if (this.panel) {
      this.panel.webview.postMessage(message);
    }
  }

  showError(message: string): void {
    this.postMessage({
      command: WEBVIEW_COMMANDS.SHOW_ERROR,
      message,
    });
  }

  setHtml(html: string): void {
    if (this.panel) {
      this.panel.webview.html = html;
    }
  }
}
