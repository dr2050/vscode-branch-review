/**
 * Shared event constants for both TypeScript and JavaScript code
 * This is the single source of truth for all custom event names
 */

export const WEBVIEW_EVENTS = {
  // Comment-related events
  COMMENTS: {
    UPDATED: 'comments:updated',
    UPDATED_FORWARDED: 'comments:updated-forwarded',
  },

  // Line selection events
  LINE_SELECTION: {
    REQUEST: 'line-selection:request',
    RESPONSE: 'line-selection:response',
    CLEAR: 'line-selection:clear',
  },

  // Selection change events
  SELECTION: {
    CHANGED: 'selection:changed',
  },
} as const;

/**
 * Helper function to dispatch custom events with consistent structure
 * @param element - The element to dispatch the event from
 * @param eventName - The event name (use WEBVIEW_EVENTS constants)
 * @param detail - Optional event detail data
 * @param options - Optional event options (bubbles, cancelable, etc.)
 */
export function dispatchCustomEvent(
  element: Element,
  eventName: string,
  detail?: any,
  options: EventInit = { bubbles: true, cancelable: true }
): void {
  const event = new CustomEvent(eventName, {
    ...options,
    detail,
  });
  element.dispatchEvent(event);
}
