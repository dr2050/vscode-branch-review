import { WEBVIEW_COMMANDS } from '../../services/constants';
import { LoadingStateRenderer } from '../LoadingStateRenderer';
import { PanelLifecycleManager } from './PanelLifecycleManager';

/**
 * Manages loading states and status updates for the review panel
 * Separated from ReviewPanel for single responsibility
 */
export class ReviewLoadingManager {
  constructor(private panelManager: PanelLifecycleManager) {}

  /**
   * Show the loading panel with initial HTML
   */
  showLoadingPanel(currentBranch: string, baseBranch: string): void {
    const panel = this.panelManager.createPanel();
    const loadingHtml = LoadingStateRenderer.generateLoadingHtml(currentBranch, baseBranch);
    this.panelManager.setHtml(loadingHtml);
  }

  /**
   * Update the loading status message
   */
  updateLoadingStatus(message: string): void {
    this.panelManager.postMessage({
      command: WEBVIEW_COMMANDS.UPDATE_LOADING_STATUS,
      message,
    });
  }

  /**
   * Hide the loading state
   */
  hideLoading(): void {
    this.panelManager.postMessage({
      command: WEBVIEW_COMMANDS.HIDE_LOADING,
    });
  }

  /**
   * Show an error message
   */
  showError(message: string): void {
    this.panelManager.showError(message);
  }
}
