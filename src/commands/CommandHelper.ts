import * as vscode from 'vscode';

/**
 * Utility class for common command patterns and validations
 * Eliminates repetitive boilerplate across command functions
 */
export class CommandHelper {
  /**
   * Get workspace root with validation
   * Throws user-friendly error if no workspace is found
   */
  static getWorkspaceRoot(): string {
    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (!workspaceFolders) {
      throw new Error('No workspace folder found');
    }
    return workspaceFolders[0].uri.fsPath;
  }

  /**
   * Validate workspace and get root path
   * Shows error message to user and returns null if invalid
   */
  static async validateWorkspace(): Promise<string | null> {
    try {
      return CommandHelper.getWorkspaceRoot();
    } catch (error) {
      vscode.window.showErrorMessage('No workspace folder found');
      return null;
    }
  }

  /**
   * Execute a command with consistent error handling
   * Shows user-friendly error messages and logs detailed errors
   */
  static async executeWithErrorHandling<T>(
    operation: () => Promise<T>,
    errorMessage: string
  ): Promise<T | null> {
    try {
      return await operation();
    } catch (error) {
      const fullMessage = `${errorMessage}: ${error instanceof Error ? error.message : String(error)}`;
      console.error(fullMessage, error);
      vscode.window.showErrorMessage(fullMessage);
      return null;
    }
  }

  /**
   * Show confirmation dialog with consistent styling
   */
  static async showConfirmation(
    message: string,
    confirmText: string = 'Yes',
    cancelText: string = 'No'
  ): Promise<boolean> {
    const result = await vscode.window.showQuickPick([confirmText, cancelText], {
      placeHolder: message,
    });
    return result === confirmText;
  }

  /**
   * Show success message with consistent formatting
   */
  static showSuccess(message: string): void {
    vscode.window.showInformationMessage(message);
  }

  /**
   * Show error message with consistent formatting
   */
  static showError(message: string): void {
    vscode.window.showErrorMessage(message);
  }

  /**
   * Create a command with consistent error handling wrapper
   */
  static createCommand(commandId: string, handler: () => Promise<void>): vscode.Disposable {
    return vscode.commands.registerCommand(commandId, async () => {
      await CommandHelper.executeWithErrorHandling(
        handler,
        `Failed to execute command ${commandId}`
      );
    });
  }
}
