// Base Controller - Provides common functionality for all controllers
import { Controller } from 'stimulus';
import { dispatchCustomEvent } from '../events.js';

export default class BaseController extends Controller {
  // Common VSCode message posting
  postMessage(command, data = null) {
    const message = { command };
    if (data !== null) {
      message.data = data;
    }
    window.vscode.postMessage(message);
  }

  // VSCode message posting without data wrapper (for compatibility)
  postMessageFlat(command, properties = {}) {
    const message = { command, ...properties };
    window.vscode.postMessage(message);
  }

  // Common event dispatching
  dispatchEvent(eventName, detail = {}, options = {}) {
    const targetElement = options.element || this.element;
    dispatchCustomEvent(targetElement, eventName, detail, options);
  }

  // Common feedback display
  showFeedback(message, type = 'success', duration = 1500) {
    const feedback = document.createElement('div');
    feedback.textContent = message;
    feedback.className = `br-feedback br-feedback-${type}`;
    feedback.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background-color: ${type === 'success' ? '#28a745' : type === 'error' ? '#dc3545' : '#007bff'};
      color: white;
      padding: 8px 12px;
      border-radius: 4px;
      font-size: 12px;
      z-index: 10000;
      opacity: 0;
      transition: opacity 0.3s ease;
    `;

    document.body.appendChild(feedback);

    // Fade in
    setTimeout(() => {
      feedback.style.opacity = '1';
    }, 10);

    // Fade out and remove
    setTimeout(() => {
      feedback.style.opacity = '0';
      setTimeout(() => {
        if (feedback.parentNode) {
          feedback.parentNode.removeChild(feedback);
        }
      }, 300);
    }, duration);
  }

  // Common error handling
  handleError(error, context = '') {
    console.error(`Error in ${this.constructor.name}${context ? ` (${context})` : ''}:`, error);
    this.showFeedback(`Error: ${error.message || error}`, 'error');
  }

  // Common async operation wrapper
  async safeAsync(operation, errorContext = '') {
    try {
      return await operation();
    } catch (error) {
      this.handleError(error, errorContext);
      return null;
    }
  }

  // Common element finding with error handling
  findElement(selector, required = true) {
    const element = this.element.querySelector(selector);
    if (required && !element) {
      throw new Error(`Required element not found: ${selector}`);
    }
    return element;
  }

  // Common target validation
  validateTargets(requiredTargets) {
    const missing = requiredTargets.filter(target => !this[`${target}Target`]);
    if (missing.length > 0) {
      throw new Error(`Missing required targets: ${missing.join(', ')}`);
    }
  }
}
