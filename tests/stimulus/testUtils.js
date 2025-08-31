/**
 * Test utilities for Stimulus controller testing
 */

import { Application } from 'stimulus';

/**
 * Creates a Stimulus application for testing
 * @param {Object} controllers - Object mapping controller names to controller classes
 * @returns {Application} Configured Stimulus application
 */
export function createTestApplication(controllers = {}) {
  const application = Application.start();

  // Register all provided controllers
  Object.entries(controllers).forEach(([name, controllerClass]) => {
    application.register(name, controllerClass);
  });

  return application;
}

/**
 * Sets up DOM with HTML and starts Stimulus application
 * @param {string} html - HTML string to set as document.body.innerHTML
 * @param {Object} controllers - Controllers to register
 * @returns {Application} Started application
 */
export function setupDOMWithControllers(html, controllers = {}) {
  // Create application and register controllers first
  const application = Application.start();

  Object.entries(controllers).forEach(([name, controllerClass]) => {
    application.register(name, controllerClass);
  });

  // Then set up DOM - this will trigger controller connection
  document.body.innerHTML = html;

  return application;
}

/**
 * Waits for DOM mutations to complete (useful for async Stimulus operations)
 * @param {number} timeout - Timeout in milliseconds
 * @returns {Promise} Promise that resolves after timeout
 */
export function waitForDOM(timeout = 0) {
  return new Promise(resolve => setTimeout(resolve, timeout));
}

/**
 * Simulates a click event on an element
 * @param {Element} element - Element to click
 * @param {Object} options - Event options
 */
export function simulateClick(element, options = {}) {
  const event = new MouseEvent('click', {
    bubbles: true,
    cancelable: true,
    ...options
  });
  element.dispatchEvent(event);
}

/**
 * Simulates an input event on an element
 * @param {Element} element - Input element
 * @param {string} value - Value to set
 * @param {Object} options - Event options
 */
export function simulateInput(element, value, options = {}) {
  element.value = value;
  const event = new Event('input', {
    bubbles: true,
    cancelable: true,
    ...options
  });
  element.dispatchEvent(event);
}

/**
 * Simulates a custom event
 * @param {Element} element - Element to dispatch from
 * @param {string} eventName - Event name
 * @param {Object} detail - Event detail
 * @param {Object} options - Event options
 */
export function simulateCustomEvent(element, eventName, detail = {}, options = {}) {
  const event = new CustomEvent(eventName, {
    detail,
    bubbles: true,
    cancelable: true,
    ...options
  });
  element.dispatchEvent(event);
}

/**
 * Creates a mock VSCode API with spy functions
 * @returns {Object} Mock VSCode API
 */
export function createMockVSCodeAPI() {
  return {
    postMessage: jest.fn(),
  };
}

/**
 * Helper to find elements by data attributes
 * @param {string} attribute - Data attribute name (without 'data-')
 * @param {string} value - Attribute value
 * @param {Element} container - Container to search in (defaults to document)
 * @returns {Element|null} Found element
 */
export function findByDataAttribute(attribute, value, container = document) {
  return container.querySelector(`[data-${attribute}="${value}"]`);
}

/**
 * Helper to find all elements by data attributes
 * @param {string} attribute - Data attribute name (without 'data-')
 * @param {string} value - Attribute value
 * @param {Element} container - Container to search in (defaults to document)
 * @returns {NodeList} Found elements
 */
export function findAllByDataAttribute(attribute, value, container = document) {
  return container.querySelectorAll(`[data-${attribute}="${value}"]`);
}

/**
 * Helper to get controller instance from element (with wait for connection)
 * @param {Application} application - Stimulus application
 * @param {Element} element - Element with controller
 * @param {string} controllerName - Name of controller
 * @returns {Promise<Controller|null>} Controller instance
 */
export async function getControllerInstance(application, element, controllerName) {
  // Wait for controller to connect
  await waitForDOM(10);
  return application.getControllerForElementAndIdentifier(element, controllerName);
}
