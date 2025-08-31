/**
 * Handles file-related webview messages
 * Focused on file operations like opening files
 */
export class FileMessageHandler {
  async handleOpenFile(message: any): Promise<void> {
    // Handle both message formats:
    // 1. { command: 'openFile', filePath: 'path', lineNumber: 123 } (from file_controller)
    // 2. { command: 'openFile', data: { filePath: 'path', lineNumber: 123 } } (from webview)
    const filePath = message.filePath || message.data?.filePath;
    const lineNumber = message.lineNumber || message.data?.lineNumber;

    if (!filePath) {
      throw new Error('No file path specified in openFile message');
    }

    // Only proceed if VSCode is available (not in tests)
    if (this.isVSCodeAvailable()) {
      const vscode = require('vscode');

      const workspaceFolder = vscode.workspace.workspaceFolders?.[0];

      if (!workspaceFolder) {
        throw new Error('No workspace folder found');
      }

      const fileUri = vscode.Uri.joinPath(workspaceFolder.uri, filePath);
      const document = await vscode.workspace.openTextDocument(fileUri);
      const editor = await vscode.window.showTextDocument(document);

      if (lineNumber && lineNumber > 0) {
        const position = new vscode.Position(lineNumber - 1, 0);
        editor.selection = new vscode.Selection(position, position);
        editor.revealRange(new vscode.Range(position, position));
      }
    }
  }

  private isVSCodeAvailable(): boolean {
    try {
      // Check if we're in a test environment
      if (typeof (global as any).jest !== 'undefined' || process.env.NODE_ENV === 'test') {
        return false;
      }
      // Try to access vscode module
      require('vscode');
      return true;
    } catch {
      return false;
    }
  }
}
