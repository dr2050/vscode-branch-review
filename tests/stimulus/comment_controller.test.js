/**
 * Tests for CommentController - Key scenarios only due to complexity
 */

import { setupDOMWithControllers, simulateClick, simulateCustomEvent, simulateInput, waitForDOM, getControllerInstance } from './testUtils.js';
import CommentController from '../../src/webview/controllers/comment_controller.js';

describe('CommentController', () => {
  let application;
  let mockVSCode;

  const setupCommentTable = () => {
    const html = `
      <table data-controller="comment"
             data-comment-file-path-value="/test/file.js"
             data-action="selection:changed->comment#handleSelectionChanged">
        <tbody>
          <tr data-line-id="/test/file.js:new:10">
            <td>
              <button data-line-number="10" data-action="click->comment#addComment">Add Comment</button>
            </td>
          </tr>
        </tbody>
      </table>
    `;

    application = setupDOMWithControllers(html, {
      comment: CommentController,
    });
  };

  const openDynamicCommentForm = async () => {
    setupCommentTable();
    await waitForDOM(10);

    simulateClick(document.querySelector('[data-line-number="10"]'));
    await waitForDOM(120);

    return document.querySelector('[data-comment-target="formTextarea"]');
  };

  const simulateKeydown = (element, key, options = {}) => {
    const event = new KeyboardEvent('keydown', {
      key,
      bubbles: true,
      cancelable: true,
      ...options,
    });

    element.dispatchEvent(event);
    return event;
  };

  beforeEach(async () => {
    // Set up mock VSCode API
    mockVSCode = {
      postMessage: jest.fn(),
    };
    global.window.vscode = mockVSCode;
    global.window.commentStorage = [];
  });

  afterEach(() => {
    if (application) {
      application.stop();
    }
  });

  describe('comment creation', () => {
    it('should have addComment method', async () => {
      const html = `
        <div data-controller="comment"
             data-comment-file-path-value="/test/file.js"
             data-comment-start-line-value="10"
             data-comment-end-line-value="12">
          <button data-action="click->comment#addComment">Add Comment</button>
        </div>
      `;

      application = setupDOMWithControllers(html, {
        comment: CommentController,
      });

      // Wait for controller to connect
      await waitForDOM(10);

      const controller = await getControllerInstance(application, document.querySelector('[data-controller="comment"]'), 'comment');

      // Should have addComment method
      expect(typeof controller.addComment).toBe('function');
    });

    it('should have submitForFile method', async () => {
      const html = `
        <div data-controller="comment"
             data-comment-file-path-value="/test/file.js"
             data-comment-start-line-value="10"
             data-comment-end-line-value="12">
          <div data-comment-target="commentForm">
            <textarea data-comment-target="formTextarea">This is a test comment</textarea>
            <button data-action="click->comment#submitForFile">Save</button>
          </div>
        </div>
      `;

      application = setupDOMWithControllers(html, {
        comment: CommentController,
      });

      // Wait for controller to connect
      await waitForDOM(10);

      const controller = await getControllerInstance(application, document.querySelector('[data-controller="comment"]'), 'comment');

      // Should have submitForFile method
      expect(typeof controller.submitForFile).toBe('function');
    });

    it('should submit the dynamic comment form with Cmd-Enter', async () => {
      const textarea = await openDynamicCommentForm();

      simulateInput(textarea, 'This is a shortcut comment');
      const event = simulateKeydown(textarea, 'Enter', { metaKey: true });
      await waitForDOM(120);

      expect(event.defaultPrevented).toBe(true);
      expect(mockVSCode.postMessage).toHaveBeenCalledWith({
        command: 'addComment',
        data: expect.objectContaining({
          filePath: '/test/file.js',
          startLine: 10,
          endLine: 10,
          text: 'This is a shortcut comment',
        }),
      });
    });

    it('should keep plain Enter available for multiline comments', async () => {
      const textarea = await openDynamicCommentForm();

      simulateInput(textarea, 'First line');
      const event = simulateKeydown(textarea, 'Enter');
      await waitForDOM(120);

      expect(event.defaultPrevented).toBe(false);
      expect(mockVSCode.postMessage).not.toHaveBeenCalled();
      expect(document.querySelector('[data-comment-target="formTextarea"]')).toBe(textarea);
    });

    it('should update the dynamic comment form title when selected lines change', async () => {
      await openDynamicCommentForm();

      const table = document.querySelector('[data-controller="comment"]');
      expect(document.querySelector('.br-comment-meta').textContent.trim()).toBe(
        'New comment · Lines 10'
      );

      simulateCustomEvent(table, 'selection:changed', {
        filePath: '/test/file.js',
        selectedLines: [10, 11, 12],
      });
      await waitForDOM(10);

      expect(document.querySelector('.br-comment-meta').textContent.trim()).toBe(
        'New comment · Lines 10-12'
      );
    });

    it('should cancel comment creation', async () => {
      const html = `
        <div data-controller="comment"
             data-comment-file-path-value="/test/file.js"
             data-comment-start-line-value="10"
             data-comment-end-line-value="12">
          <div data-comment-target="display">
            <button data-comment-target="addButton" data-action="click->comment#addComment">Add Comment</button>
          </div>
          <div data-comment-target="form" style="display: none;">
            <textarea data-comment-target="textarea" placeholder="Add your comment..."></textarea>
            <button data-comment-target="saveButton" data-action="click->comment#submitForFile">Save</button>
            <button data-comment-target="cancelButton" data-action="click->comment#cancel">Cancel</button>
          </div>
        </div>
      `;

      application = setupDOMWithControllers(html, {
        comment: CommentController,
      });


      // Wait for controller to connect
      await waitForDOM(10);

      const addButton = document.querySelector('[data-comment-target="addButton"]');
      const display = document.querySelector('[data-comment-target="display"]');
      const form = document.querySelector('[data-comment-target="form"]');
      const textarea = document.querySelector('[data-comment-target="textarea"]');
      const cancelButton = document.querySelector('[data-comment-target="cancelButton"]');

      // Initially display should be visible, form hidden
      expect(display.style.display).not.toBe('none');
      expect(form.style.display).toBe('none');

      // Enter text in textarea (simulating form being opened)
      simulateInput(textarea, 'This will be cancelled');
      form.style.display = 'block'; // Simulate form being shown
      display.style.display = 'none'; // Simulate display being hidden

      // Cancel
      simulateClick(cancelButton);
      await waitForDOM(10);

      // Form should be hidden, display should be visible
      expect(form.style.display).toBe('none');
      expect(display.style.display).toBe('block');

      // Textarea should still contain the text (cancel doesn't clear it)
      expect(textarea.value).toBe('This will be cancelled');

      // Should not post any message
      expect(mockVSCode.postMessage).not.toHaveBeenCalled();
    });
  });

  describe('existing comment display', () => {
    it('should display existing comment correctly', async () => {
      const html = `
        <div data-controller="comment"
             data-comment-file-path-value="/test/file.js"
             data-comment-start-line-value="10"
             data-comment-end-line-value="12"
             data-comment-comment-id-value="comment-123"
             data-comment-text-value="Existing comment text">
          <div data-comment-target="display">
            <div data-comment-target="text">Existing comment text</div>
            <button data-comment-target="editButton" data-action="click->comment#edit">Edit</button>
            <button data-comment-target="deleteButton" data-action="click->comment#deleteInline">Delete</button>
          </div>
          <div data-comment-target="form" style="display: none;">
            <textarea data-comment-target="textarea"></textarea>
            <button data-comment-target="updateButton" data-action="click->comment#update">Update</button>
            <button data-comment-target="cancelButton" data-action="click->comment#cancel">Cancel</button>
          </div>
        </div>
      `;

      application = setupDOMWithControllers(html, {
        comment: CommentController,
      });


      // Wait for controller to connect
      await waitForDOM(10);
const display = document.querySelector('[data-comment-target="display"]');
      const text = document.querySelector('[data-comment-target="text"]');

      expect(display.style.display).not.toBe('none');
      expect(text.textContent).toBe('Existing comment text');
    });

    it('should enter edit mode when edit button is clicked', async () => {
      const html = `
        <div data-controller="comment"
             data-comment-file-path-value="/test/file.js"
             data-comment-start-line-value="10"
             data-comment-end-line-value="12"
             data-comment-comment-id-value="comment-123"
             data-comment-text-value="Existing comment text">
          <div data-comment-target="display">
            <div data-comment-target="text">Existing comment text</div>
            <button data-comment-target="editButton" data-action="click->comment#edit">Edit</button>
            <button data-comment-target="deleteButton" data-action="click->comment#deleteInline">Delete</button>
          </div>
          <div data-comment-target="form" style="display: none;">
            <textarea data-comment-target="textarea"></textarea>
            <button data-comment-target="updateButton" data-action="click->comment#update">Update</button>
            <button data-comment-target="cancelButton" data-action="click->comment#cancel">Cancel</button>
          </div>
        </div>
      `;

      application = setupDOMWithControllers(html, {
        comment: CommentController,
      });


      // Wait for controller to connect
      await waitForDOM(10);
const editButton = document.querySelector('[data-comment-target="editButton"]');
      const display = document.querySelector('[data-comment-target="display"]');
      const form = document.querySelector('[data-comment-target="form"]');
      const textarea = document.querySelector('[data-comment-target="textarea"]');

      // Click edit
      simulateClick(editButton);
      await waitForDOM(10);

      // Display should be hidden, form should be visible
      expect(display.style.display).toBe('none');
      expect(form.style.display).toBe('block');

      // Textarea should be populated with existing text
      expect(textarea.value).toBe('Existing comment text');
    });

    it('should delete comment when delete button is clicked', async () => {
      const html = `
        <table>
          <tr>
            <td>
              <div data-controller="comment"
                   data-comment-file-path-value="/test/file.js"
                   data-comment-start-line-value="10"
                   data-comment-end-line-value="12"
                   data-comment-comment-id-value="comment-123"
                   data-comment-text-value="Existing comment text">
                <div data-comment-target="display">
                  <div data-comment-target="text">Existing comment text</div>
                  <button data-comment-target="editButton" data-action="click->comment#edit">Edit</button>
                  <button data-comment-target="deleteButton" data-action="click->comment#deleteInline">Delete</button>
                </div>
              </div>
            </td>
          </tr>
        </table>
      `;

      application = setupDOMWithControllers(html, {
        comment: CommentController,
      });


      // Wait for controller to connect
      await waitForDOM(10);
const deleteButton = document.querySelector('[data-comment-target="deleteButton"]');

      // Click delete
      simulateClick(deleteButton);
      await waitForDOM(10);

      // Should post delete message
      expect(mockVSCode.postMessage).toHaveBeenCalledWith({
        command: 'deleteComment',
        data: {
          commentId: 'comment-123',
        }
      });

      // The table row should be removed
      expect(document.querySelector('tr')).toBeNull();
    });
  });

  describe('validation', () => {
    it('should not save empty comments', async () => {
      const html = `
        <div data-controller="comment"
             data-comment-file-path-value="/test/file.js"
             data-comment-start-line-value="10"
             data-comment-end-line-value="12">
          <button data-comment-target="addButton" data-action="click->comment#addComment">Add Comment</button>
          <div data-comment-target="form" style="display: none;">
            <textarea data-comment-target="textarea" placeholder="Add your comment..."></textarea>
            <button data-comment-target="saveButton" data-action="click->comment#submitForFile">Save</button>
          </div>
        </div>
      `;

      application = setupDOMWithControllers(html, {
        comment: CommentController,
      });


      // Wait for controller to connect
      await waitForDOM(10);
const addButton = document.querySelector('[data-comment-target="addButton"]');
      const saveButton = document.querySelector('[data-comment-target="saveButton"]');

      // Open form
      simulateClick(addButton);
      await waitForDOM(10);

      // Try to save without entering text
      simulateClick(saveButton);
      await waitForDOM(10);

      // Should not post message for empty comment
      expect(mockVSCode.postMessage).not.toHaveBeenCalled();
    });

    it('should not save whitespace-only comments', async () => {
      const html = `
        <div data-controller="comment"
             data-comment-file-path-value="/test/file.js"
             data-comment-start-line-value="10"
             data-comment-end-line-value="12">
          <button data-comment-target="addButton" data-action="click->comment#addComment">Add Comment</button>
          <div data-comment-target="form" style="display: none;">
            <textarea data-comment-target="textarea" placeholder="Add your comment..."></textarea>
            <button data-comment-target="saveButton" data-action="click->comment#submitForFile">Save</button>
          </div>
        </div>
      `;

      application = setupDOMWithControllers(html, {
        comment: CommentController,
      });


      // Wait for controller to connect
      await waitForDOM(10);
const addButton = document.querySelector('[data-comment-target="addButton"]');
      const textarea = document.querySelector('[data-comment-target="textarea"]');
      const saveButton = document.querySelector('[data-comment-target="saveButton"]');

      // Open form
      simulateClick(addButton);
      await waitForDOM(10);

      // Enter only whitespace
      simulateInput(textarea, '   \n\t  ');

      // Try to save
      simulateClick(saveButton);
      await waitForDOM(10);

      // Should not post message for whitespace-only comment
      expect(mockVSCode.postMessage).not.toHaveBeenCalled();
    });
  });
});
