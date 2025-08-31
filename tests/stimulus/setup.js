/**
 * Jest setup file for Stimulus controller tests
 * This file runs before each test to set up the testing environment
 */

// Import MutationObserver polyfill for jsdom
import 'mutationobserver-shim';

// Mock VSCode API globally
global.vscode = {
  postMessage: jest.fn(),
};

// Make vscode available on window for webview controllers
global.window = global.window || {};
global.window.vscode = global.vscode;

// Mock common browser APIs that might be used
global.navigator = {
  clipboard: {
    writeText: jest.fn().mockResolvedValue(undefined),
  },
};

// Mock document.execCommand for fallback clipboard operations
global.document.execCommand = jest.fn().mockReturnValue(true);

// Clear all mocks before each test
beforeEach(() => {
  jest.clearAllMocks();

  // Clear DOM
  document.body.innerHTML = '';
  document.head.innerHTML = '';

  // Reset global state
  global.window.commentStorage = [];
});
