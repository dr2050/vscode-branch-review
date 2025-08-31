/**
 * Tests for FileController
 */

import { setupDOMWithControllers, simulateClick, waitForDOM } from './testUtils.js';
import FileController from '../../src/webview/controllers/file_controller.js';
import BaseController from '../../src/webview/controllers/base_controller.js';
import { ClipboardUtil } from '../../src/webview/utils/clipboard.js';

// Mock the ClipboardUtil
jest.mock('../../src/webview/utils/clipboard.js', () => ({
  ClipboardUtil: {
    copyToClipboard: jest.fn(),
  },
}));

describe('FileController', () => {
  let application;
  let mockVSCode;

  beforeEach(async () => {
    // Set up mock VSCode API
    mockVSCode = {
      postMessage: jest.fn(),
    };
    global.window.vscode = mockVSCode;

    // Clear clipboard mock
    ClipboardUtil.copyToClipboard.mockClear();
  });

  afterEach(() => {
    if (application) {
      application.stop();
    }
  });

  describe('open action', () => {
    it('should post openFile message with correct file path', async () => {
      const html = `
        <div data-controller="file" data-file-file-path-value="/path/to/file.js">
          <button data-action="click->file#open">Open File</button>
        </div>
      `;

      application = setupDOMWithControllers(html, {
        file: FileController,
      });


      // Wait for controller to connect
      await waitForDOM(10);
// Wait for controller to connect
      await waitForDOM(10);

      const button = document.querySelector('button');
      simulateClick(button);

      expect(mockVSCode.postMessage).toHaveBeenCalledWith({
        command: 'openFile',
        filePath: '/path/to/file.js',
      });
    });

    it('should handle empty file path', async () => {
      const html = `
        <div data-controller="file" data-file-file-path-value="">
          <button data-action="click->file#open">Open File</button>
        </div>
      `;

      application = setupDOMWithControllers(html, {
        file: FileController,
      });


      // Wait for controller to connect
      await waitForDOM(10);
const button = document.querySelector('button');
      simulateClick(button);

      expect(mockVSCode.postMessage).toHaveBeenCalledWith({
        command: 'openFile',
        filePath: '',
      });
    });
  });

  describe('copy action', () => {
    it('should copy file path to clipboard and show success feedback', async () => {
      ClipboardUtil.copyToClipboard.mockResolvedValue(true);

      const html = `
        <div data-controller="file" data-file-file-path-value="/path/to/file.js">
          <button data-action="click->file#copy">Copy Path</button>
        </div>
      `;

      application = setupDOMWithControllers(html, {
        file: FileController,
      });


      // Wait for controller to connect
      await waitForDOM(10);
const button = document.querySelector('button');
      simulateClick(button);

      // Wait for async operation
      await waitForDOM(10);

      expect(ClipboardUtil.copyToClipboard).toHaveBeenCalledWith('/path/to/file.js');

      // Check that success feedback was shown
      const feedback = document.querySelector('.br-feedback');
      expect(feedback).toBeTruthy();
      expect(feedback.textContent).toBe('Copied!');
      expect(feedback.classList.contains('br-feedback-success')).toBe(true);
    });

    it('should show error feedback when clipboard copy fails', async () => {
      ClipboardUtil.copyToClipboard.mockResolvedValue(false);

      const html = `
        <div data-controller="file" data-file-file-path-value="/path/to/file.js">
          <button data-action="click->file#copy">Copy Path</button>
        </div>
      `;

      application = setupDOMWithControllers(html, {
        file: FileController,
      });


      // Wait for controller to connect
      await waitForDOM(10);
const button = document.querySelector('button');
      simulateClick(button);

      // Wait for async operation
      await waitForDOM(10);

      expect(ClipboardUtil.copyToClipboard).toHaveBeenCalledWith('/path/to/file.js');

      // Check that error feedback was shown
      const feedback = document.querySelector('.br-feedback');
      expect(feedback).toBeTruthy();
      expect(feedback.textContent).toBe('Failed to copy');
      expect(feedback.classList.contains('br-feedback-error')).toBe(true);
    });

    it('should handle clipboard exception gracefully', async () => {
      ClipboardUtil.copyToClipboard.mockRejectedValue(new Error('Clipboard error'));

      const html = `
        <div data-controller="file" data-file-file-path-value="/path/to/file.js">
          <button data-action="click->file#copy">Copy Path</button>
        </div>
      `;

      application = setupDOMWithControllers(html, {
        file: FileController,
      });


      // Wait for controller to connect
      await waitForDOM(10);
const button = document.querySelector('button');

      // Should not throw
      expect(() => simulateClick(button)).not.toThrow();

      await waitForDOM(10);

      expect(ClipboardUtil.copyToClipboard).toHaveBeenCalledWith('/path/to/file.js');
    });
  });

  describe('inheritance from BaseController', () => {
    it('should extend BaseController', async () => {
      expect(FileController.prototype).toBeInstanceOf(BaseController);
    });

    it('should have access to BaseController methods', async () => {
      const html = `
        <div data-controller="file" data-file-file-path-value="/test.js">
        </div>
      `;

      application = setupDOMWithControllers(html, {
        file: FileController,
      });


      // Wait for controller to connect
      await waitForDOM(10);
const element = document.querySelector('[data-controller="file"]');
      await waitForDOM(10);
      const controller = application.getControllerForElementAndIdentifier(element, 'file');

      // Check that BaseController methods are available
      expect(typeof controller.postMessage).toBe('function');
      expect(typeof controller.postMessageFlat).toBe('function');
      expect(typeof controller.showFeedback).toBe('function');
    });
  });
});
