import * as vscode from 'vscode';
import { CommentStorage } from '../services';
import { CommandHelper } from './CommandHelper';

export async function createClearCommentsCommand(
  commentStorage: CommentStorage
): Promise<vscode.Disposable> {
  return CommandHelper.createCommand('branchReview.clearComments', async () => {
    const totalComments = commentStorage.getAllComments().length;

    const confirmed = await CommandHelper.showConfirmation(
      `Are you sure you want to clear ALL ${totalComments} comments globally? (This includes comments from all branch comparisons)`
    );

    if (confirmed) {
      commentStorage.clearAllComments();
      CommandHelper.showSuccess(`Cleared all ${totalComments} comments globally`);
    }
  });
}
