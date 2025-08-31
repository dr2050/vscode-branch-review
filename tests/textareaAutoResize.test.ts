/**
 * Test for textarea auto-resize functionality in comment forms
 */

import { JSDOM } from 'jsdom';

// Mock Stimulus controller for testing
class MockCommentController {
  autoResizeTextarea(textarea: HTMLTextAreaElement) {
    if (!textarea) return;

    // Reset height to auto to get the natural height
    textarea.style.height = 'auto';

    // Calculate the new height based on scroll height
    const newHeight = Math.min(Math.max(textarea.scrollHeight, 80), 300); // Min 80px, max 300px

    // Set the new height
    textarea.style.height = `${newHeight}px`;

    // Add scrollable class if content exceeds max height
    if (textarea.scrollHeight > 300) {
      textarea.classList.add('scrollable');
    } else {
      textarea.classList.remove('scrollable');
    }
  }

  handleTextareaInput(event: Event) {
    const target = event.target as HTMLTextAreaElement;
    this.autoResizeTextarea(target);
  }
}

describe('Textarea Auto-Resize Functionality', () => {
  let dom: JSDOM;
  let document: Document;
  let controller: MockCommentController;

  beforeEach(() => {
    // Set up JSDOM environment
    dom = new JSDOM(
      `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            .br-comment-textarea {
              width: 100%;
              min-height: 80px;
              max-height: 300px;
              padding: 12px;
              border: 1px solid #d0d7de;
              border-radius: 6px;
              resize: none;
              font-family: sans-serif;
              font-size: 14px;
              line-height: 1.5;
              background-color: #ffffff;
              margin-bottom: 12px;
              overflow-y: hidden;
              transition: height 0.1s ease;
              box-sizing: border-box;
            }
            .br-comment-textarea.scrollable {
              overflow-y: auto;
            }
          </style>
        </head>
        <body>
          <textarea class="br-comment-textarea" placeholder="Enter your comment..." rows="3"></textarea>
        </body>
      </html>
    `,
      {
        pretendToBeVisual: true,
        resources: 'usable',
      }
    );

    document = dom.window.document;
    global.document = document;
    global.window = dom.window as any;

    controller = new MockCommentController();
  });

  afterEach(() => {
    dom.window.close();
  });

  test('should initialize textarea with minimum height', () => {
    const textarea = document.querySelector('.br-comment-textarea') as HTMLTextAreaElement;
    expect(textarea).toBeTruthy();

    // Mock scrollHeight for empty textarea
    Object.defineProperty(textarea, 'scrollHeight', {
      value: 60,
      writable: true,
    });

    controller.autoResizeTextarea(textarea);

    // Should use minimum height of 80px
    expect(textarea.style.height).toBe('80px');
    expect(textarea.classList.contains('scrollable')).toBe(false);
  });

  test('should expand textarea for multi-line content', () => {
    const textarea = document.querySelector('.br-comment-textarea') as HTMLTextAreaElement;

    // Simulate content that would create a taller textarea
    textarea.value = 'Line 1\\nLine 2\\nLine 3\\nLine 4\\nLine 5';

    // Mock scrollHeight for multi-line content
    Object.defineProperty(textarea, 'scrollHeight', {
      value: 150,
      writable: true,
    });

    controller.autoResizeTextarea(textarea);

    // Should expand to accommodate content
    expect(textarea.style.height).toBe('150px');
    expect(textarea.classList.contains('scrollable')).toBe(false);
  });

  test('should limit textarea to maximum height and add scrollable class', () => {
    const textarea = document.querySelector('.br-comment-textarea') as HTMLTextAreaElement;

    // Simulate very long content
    textarea.value = Array(50).fill('This is a very long line of text').join('\\n');

    // Mock scrollHeight for very long content
    Object.defineProperty(textarea, 'scrollHeight', {
      value: 500,
      writable: true,
    });

    controller.autoResizeTextarea(textarea);

    // Should be limited to max height and have scrollable class
    expect(textarea.style.height).toBe('300px');
    expect(textarea.classList.contains('scrollable')).toBe(true);
  });

  test('should handle input events correctly', () => {
    const textarea = document.querySelector('.br-comment-textarea') as HTMLTextAreaElement;

    // Mock scrollHeight
    Object.defineProperty(textarea, 'scrollHeight', {
      value: 120,
      writable: true,
    });

    // Create input event
    const inputEvent = new dom.window.Event('input', { bubbles: true });
    Object.defineProperty(inputEvent, 'target', {
      value: textarea,
      writable: false,
    });

    // Spy on autoResizeTextarea method
    const autoResizeSpy = jest.spyOn(controller, 'autoResizeTextarea');

    // Handle the input event
    controller.handleTextareaInput(inputEvent);

    // Should call autoResizeTextarea with the textarea
    expect(autoResizeSpy).toHaveBeenCalledWith(textarea);
    expect(textarea.style.height).toBe('120px');
  });

  test('should remove scrollable class when content shrinks', () => {
    const textarea = document.querySelector('.br-comment-textarea') as HTMLTextAreaElement;

    // First, set it to scrollable state
    Object.defineProperty(textarea, 'scrollHeight', {
      value: 500,
      writable: true,
    });
    controller.autoResizeTextarea(textarea);
    expect(textarea.classList.contains('scrollable')).toBe(true);

    // Now shrink the content
    Object.defineProperty(textarea, 'scrollHeight', {
      value: 120,
      writable: true,
    });
    controller.autoResizeTextarea(textarea);

    // Should remove scrollable class and adjust height
    expect(textarea.style.height).toBe('120px');
    expect(textarea.classList.contains('scrollable')).toBe(false);
  });

  test('should handle null/undefined textarea gracefully', () => {
    // Should not throw error with null textarea
    expect(() => {
      controller.autoResizeTextarea(null as any);
    }).not.toThrow();

    expect(() => {
      controller.autoResizeTextarea(undefined as any);
    }).not.toThrow();
  });

  test('should reset height to auto before calculating new height', () => {
    const textarea = document.querySelector('.br-comment-textarea') as HTMLTextAreaElement;

    // Set initial height
    textarea.style.height = '200px';

    // Mock scrollHeight
    Object.defineProperty(textarea, 'scrollHeight', {
      value: 100,
      writable: true,
    });

    controller.autoResizeTextarea(textarea);

    // Should have reset to auto first, then set to calculated height
    expect(textarea.style.height).toBe('100px');
  });

  test('should maintain minimum height even with very small content', () => {
    const textarea = document.querySelector('.br-comment-textarea') as HTMLTextAreaElement;

    // Mock very small scrollHeight
    Object.defineProperty(textarea, 'scrollHeight', {
      value: 20,
      writable: true,
    });

    controller.autoResizeTextarea(textarea);

    // Should maintain minimum height of 80px
    expect(textarea.style.height).toBe('80px');
  });

  test('should initialize existing textareas on connect', () => {
    // Add multiple textareas to the DOM
    const container = document.createElement('div');
    container.innerHTML = `
      <textarea class="br-comment-textarea">First textarea with content</textarea>
      <textarea class="br-comment-textarea">Second textarea with more content that spans multiple lines</textarea>
    `;
    document.body.appendChild(container);

    const textareas = container.querySelectorAll(
      '.br-comment-textarea'
    ) as NodeListOf<HTMLTextAreaElement>;

    // Mock scrollHeight for different textareas
    Object.defineProperty(textareas[0], 'scrollHeight', {
      value: 100,
      writable: true,
    });
    Object.defineProperty(textareas[1], 'scrollHeight', {
      value: 180,
      writable: true,
    });

    // Create a mock controller with the container as element
    const mockControllerWithElement = {
      element: container,
      autoResizeTextarea: controller.autoResizeTextarea.bind(controller),
      initializeExistingTextareas() {
        const existingTextareas = this.element.querySelectorAll('.br-comment-textarea');
        existingTextareas.forEach(element => {
          this.autoResizeTextarea(element as HTMLTextAreaElement);
        });
      },
    };

    // Call initializeExistingTextareas
    mockControllerWithElement.initializeExistingTextareas();

    // Should have auto-resized both textareas
    expect(textareas[0].style.height).toBe('100px');
    expect(textareas[1].style.height).toBe('180px');

    // Cleanup
    document.body.removeChild(container);
  });

  test('should auto-resize when content is set programmatically', async () => {
    const textarea = document.querySelector('.br-comment-textarea') as HTMLTextAreaElement;

    // Set content programmatically (simulating edit mode)
    const multiLineContent = 'Line 1\nLine 2\nLine 3\nLine 4';
    textarea.value = multiLineContent;

    // Mock scrollHeight for the new content
    Object.defineProperty(textarea, 'scrollHeight', {
      value: 160,
      writable: true,
    });

    // Simulate the setTimeout behavior with a Promise
    await new Promise(resolve => {
      setTimeout(() => {
        controller.autoResizeTextarea(textarea);
        resolve(undefined);
      }, 0);
    });

    // Should have resized to accommodate the content
    expect(textarea.style.height).toBe('160px');
    expect(textarea.classList.contains('scrollable')).toBe(false);
  });
});
