/**
 * Message handler - coordinates webview message handling via focused sub-handlers
 *
 * 🤖 AI GUIDANCE:
 * - This class should ONLY route messages to appropriate sub-handlers
 * - NEVER add message handling logic here - create focused sub-handlers instead
 * - Each message type should have its own handler in messageHandlers/
 * - Follow the pattern: receive message → route to sub-handler → handle errors
 */
import {
  WEBVIEW_COMMANDS,
  GitBranchManager,
  GitDiffExecutor,
  CommentStorage,
  FileDiff,
} from '../services';
import { ErrorHandler } from '../shared';
import {
  CommentMessageHandler,
  DiffMessageHandler,
  FileMessageHandler,
  ReviewMessageHandler,
} from './messageHandlers';

export class MessageHandler {
  private commentHandler: CommentMessageHandler;
  private diffHandler: DiffMessageHandler;
  private fileHandler: FileMessageHandler;
  private reviewHandler: ReviewMessageHandler;

  constructor(
    private gitBranchManager: GitBranchManager,
    private gitDiffExecutor: GitDiffExecutor,
    private commentStorage: CommentStorage,
    private reviewPanel: any, // ReviewPanel - avoiding circular dependency
    private workspaceRoot: string,
    private updateCurrentDiff: (diff: FileDiff[]) => void,
    private loadReviewContent: (
      currentBranch: string,
      baseBranch: string,
      diff: FileDiff[],
      compareType?: 'branch' | 'commit'
    ) => Promise<void>,
    private getCurrentDiff: () => FileDiff[]
  ) {
    // Initialize focused sub-handlers
    this.commentHandler = new CommentMessageHandler(
      commentStorage,
      gitBranchManager,
      workspaceRoot,
      reviewPanel,
      getCurrentDiff
    );

    this.diffHandler = new DiffMessageHandler(
      gitBranchManager,
      gitDiffExecutor,
      workspaceRoot,
      reviewPanel,
      updateCurrentDiff,
      loadReviewContent
    );

    this.fileHandler = new FileMessageHandler();

    this.reviewHandler = new ReviewMessageHandler();
  }

  async handleMessage(message: any): Promise<void> {
    try {
      switch (message.command) {
        // Comment-related messages
        case WEBVIEW_COMMANDS.ADD_COMMENT:
          await this.commentHandler.handleAddComment(message.data);
          break;

        case WEBVIEW_COMMANDS.UPDATE_COMMENT:
          await this.commentHandler.handleUpdateComment(message.data);
          break;

        case WEBVIEW_COMMANDS.DELETE_COMMENT:
          await this.commentHandler.handleDeleteComment(message.data);
          break;

        case WEBVIEW_COMMANDS.DELETE_ALL_COMMENTS:
          await this.commentHandler.handleDeleteAllComments();
          break;

        // Diff-related messages
        case WEBVIEW_COMMANDS.REFRESH_DIFF:
          await this.diffHandler.handleRefreshDiff();
          break;

        case WEBVIEW_COMMANDS.CHANGE_BRANCH:
          await this.diffHandler.handleChangeBranch(message.data);
          break;

        // File-related messages
        case WEBVIEW_COMMANDS.OPEN_FILE:
          await this.fileHandler.handleOpenFile(message);
          break;

        // Review-related messages
        case WEBVIEW_COMMANDS.SUBMIT_COMMENTS:
          await this.reviewHandler.handleSubmitComments();
          break;

        default:
        // Ignore unknown commands
      }
    } catch (error) {
      ErrorHandler.handleError(
        error,
        ErrorHandler.createContext('MessageHandler', 'handleMessage', { command: message.command }),
        false // Don't show VSCode error message since we show it in the webview
      );
      this.reviewPanel.showError(
        `Failed to handle message: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }
}
