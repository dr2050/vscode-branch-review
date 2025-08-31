import * as vscode from 'vscode';

/**
 * Handles review-related webview messages
 * Focused on review submission and overall review operations
 */
export class ReviewMessageHandler {
  async handleSubmitComments(): Promise<void> {
    // Trigger the VSCode command that handles comment submission
    await vscode.commands.executeCommand('branchReview.submitComments');
  }
}
