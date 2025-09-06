import * as fs from 'fs';
import * as path from 'path';

/**
 * Bridge for communication between standalone MCP server and extension UI
 * Uses file-based notifications to trigger UI updates
 */
export class UINotificationBridge {
  private notificationFile: string;

  constructor(workspaceRoot: string) {
    // Create notification file in .vscode directory
    const vscodeDir = path.join(workspaceRoot, '.vscode');
    if (!fs.existsSync(vscodeDir)) {
      fs.mkdirSync(vscodeDir, { recursive: true });
    }
    this.notificationFile = path.join(vscodeDir, 'branch-review-notifications.json');
  }

  /**
   * Notify the extension that comments have been updated
   * This will trigger a UI refresh
   */
  notifyCommentsUpdated(): void {
    try {
      const notification = {
        type: 'commentsUpdated',
        timestamp: new Date().toISOString(),
        // Add a random component to ensure file change detection
        id: Math.random().toString(36).substr(2, 9)
      };

      fs.writeFileSync(this.notificationFile, JSON.stringify(notification, null, 2));
    } catch (error) {
      console.warn('[UINotificationBridge] Failed to write notification:', error);
    }
  }

  /**
   * Get the notification file path for watching
   */
  getNotificationFilePath(): string {
    return this.notificationFile;
  }

  /**
   * Clean up notification file
   */
  cleanup(): void {
    try {
      if (fs.existsSync(this.notificationFile)) {
        fs.unlinkSync(this.notificationFile);
      }
    } catch (error) {
      console.warn('[UINotificationBridge] Failed to cleanup notification file:', error);
    }
  }
}
