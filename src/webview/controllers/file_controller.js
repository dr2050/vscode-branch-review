// File Controller - Handles file opening and copying operations
import BaseController from './base_controller.js';
import { ClipboardUtil } from '../utils/clipboard.js';

export default class FileController extends BaseController {
  static values = { filePath: String };

  open() {
    this.postMessageFlat('openFile', { filePath: this.filePathValue });
  }

  async copy() {
    try {
      const success = await ClipboardUtil.copyToClipboard(this.filePathValue);
      if (success) {
        this.showFeedback('Copied!');
      } else {
        this.showFeedback('Failed to copy', 'error');
      }
    } catch (error) {
      this.showFeedback('Failed to copy', 'error');
    }
  }
}
