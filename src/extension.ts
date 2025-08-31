import * as vscode from 'vscode';
import { ServiceFactory } from './services';
import { ReviewPanel } from './ui';
import {
  createStartReviewCommand,
  createSubmitCommentsCommand,
  createClearCommentsCommand,
} from './commands';

export async function activate(context: vscode.ExtensionContext) {
  try {
    // Create all services with proper dependency injection
    const services = ServiceFactory.createServices(context);
    let currentReviewPanel: ReviewPanel | undefined;

    // Helper functions for panel management
    const getCurrentReviewPanel = () => currentReviewPanel;
    const setCurrentReviewPanel = (panel: ReviewPanel | undefined) => {
      currentReviewPanel = panel;
    };

    // Register commands using the service factory
    const startReviewCommand = await createStartReviewCommand(
      context,
      services.gitStatusChecker,
      services.gitBranchManager,
      services.gitDiffExecutor,
      services.commentStorage,
      getCurrentReviewPanel,
      setCurrentReviewPanel
    );

    const submitCommentsCommand = await createSubmitCommentsCommand(
      services.gitBranchManager,
      services.gitDiffExecutor,
      services.gitStatusChecker,
      services.commentStorage,
      getCurrentReviewPanel
    );

    const clearCommentsCommand = await createClearCommentsCommand(services.commentStorage);

    context.subscriptions.push(startReviewCommand, submitCommentsCommand, clearCommentsCommand);
  } catch (error) {
    throw error;
  }
}

export function deactivate() {}
