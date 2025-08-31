/**
 * Tests for BranchController
 */

import { setupDOMWithControllers, simulateClick, simulateInput, waitForDOM } from './testUtils.js';
import BranchController from '../../src/webview/controllers/branch_controller.js';

describe('BranchController', () => {
  let application;
  let mockVSCode;

  beforeEach(async () => {
    // Set up mock VSCode API
    mockVSCode = {
      postMessage: jest.fn(),
    };
    global.window.vscode = mockVSCode;
  });

  afterEach(() => {
    if (application) {
      application.stop();
    }
  });

  describe('initialization', () => {
    it('should initialize with branch data and filter out current branch', async () => {
      const branches = ['main', 'feature/test', 'develop', 'hotfix/bug'];
      const currentBranch = 'main';
      const selectedBranch = 'develop';

      const html = `
        <div data-controller="branch"
             data-branch-branches-value='${JSON.stringify(branches)}'
             data-branch-current-value="${currentBranch}"
             data-branch-selected-value="${selectedBranch}">
          <input data-branch-target="input" type="text" readonly>
          <div data-branch-target="dropdown" style="display: none;">
            <input data-branch-target="searchInput" type="text" placeholder="Search branches...">
            <div data-branch-target="list"></div>
          </div>
        </div>
      `;

      application = setupDOMWithControllers(html, {
        branch: BranchController,
      });


      // Wait for controller to connect
      await waitForDOM(10);
const element = document.querySelector('[data-controller="branch"]');
      await waitForDOM(10);
      const controller = application.getControllerForElementAndIdentifier(element, 'branch');

      // Should filter out current branch
      expect(controller.filteredBranches).toEqual(['feature/test', 'develop', 'hotfix/bug']);
      expect(controller.filteredBranches).not.toContain('main');

      // Should set initial input value with truncation
      const input = document.querySelector('[data-branch-target="input"]');
      expect(input.value).toBe('develop');
      expect(input.title).toBe('develop');
    });

    it('should truncate long branch names in input', async () => {
      const longBranchName = 'feature/very-long-branch-name-that-exceeds-normal-length';
      const branches = [longBranchName];

      const html = `
        <div data-controller="branch"
             data-branch-branches-value='${JSON.stringify(branches)}'
             data-branch-current-value="main"
             data-branch-selected-value="${longBranchName}">
          <input data-branch-target="input" type="text" readonly>
          <div data-branch-target="dropdown" style="display: none;">
            <div data-branch-target="list"></div>
          </div>
        </div>
      `;

      application = setupDOMWithControllers(html, {
        branch: BranchController,
      });


      // Wait for controller to connect
      await waitForDOM(10);
const input = document.querySelector('[data-branch-target="input"]');
      expect(input.value).toBe('feature/very...mal-length');
      expect(input.title).toBe(longBranchName);
    });
  });

  describe('dropdown functionality', () => {
    let controller, input, dropdown;

    beforeEach(async () => {
      const branches = ['main', 'feature/test', 'develop'];
      const html = `
        <div data-controller="branch"
             data-branch-branches-value='${JSON.stringify(branches)}'
             data-branch-current-value="main"
             data-branch-selected-value="develop">
          <input data-branch-target="input" type="text" readonly data-action="click->branch#toggle">
          <div data-branch-target="dropdown" style="display: none;">
            <input data-branch-target="searchInput" type="text" placeholder="Search branches...">
            <div data-branch-target="list"></div>
          </div>
        </div>
      `;

      application = setupDOMWithControllers(html, {
        branch: BranchController,
      });


      // Wait for controller to connect
      await waitForDOM(10);
const element = document.querySelector('[data-controller="branch"]');
      controller = application.getControllerForElementAndIdentifier(element, 'branch');
      input = document.querySelector('[data-branch-target="input"]');
      dropdown = document.querySelector('[data-branch-target="dropdown"]');
    });

    it('should open dropdown when input is clicked', async () => {
      expect(dropdown.style.display).toBe('none');
      expect(controller.isOpen).toBe(false);

      simulateClick(input);
      await waitForDOM(10);

      expect(dropdown.style.display).toBe('block');
      expect(controller.isOpen).toBe(true);
      expect(input.classList.contains('active')).toBe(true);
    });

    it('should close dropdown when clicked again', async () => {
      // Open first
      simulateClick(input);
      await waitForDOM(10);
      expect(controller.isOpen).toBe(true);

      // Close
      simulateClick(input);
      await waitForDOM(10);
      expect(dropdown.style.display).toBe('none');
      expect(controller.isOpen).toBe(false);
      expect(input.classList.contains('active')).toBe(false);
    });

    it('should render branch list when opened', async () => {
      simulateClick(input);
      await waitForDOM(10);

      const list = document.querySelector('[data-branch-target="list"]');
      const branchItems = list.querySelectorAll('.branch-item');

      expect(branchItems).toHaveLength(2); // 'feature/test' and 'develop' (main is filtered out)
      expect(branchItems[0].textContent).toContain('feature/test');
      expect(branchItems[1].textContent).toContain('develop');
    });

    it('should highlight selected branch', async () => {
      simulateClick(input);
      await waitForDOM(10);

      const list = document.querySelector('[data-branch-target="list"]');
      const selectedItem = list.querySelector('.branch-item.selected');

      expect(selectedItem).toBeTruthy();
      expect(selectedItem.dataset.branch).toBe('develop');
    });
  });

  describe('search functionality', () => {
    let controller, searchInput;

    beforeEach(async () => {
      const branches = ['main', 'feature/auth', 'feature/ui', 'develop', 'hotfix/login'];
      const html = `
        <div data-controller="branch"
             data-branch-branches-value='${JSON.stringify(branches)}'
             data-branch-current-value="main"
             data-branch-selected-value="develop">
          <input data-branch-target="input" type="text" readonly data-action="click->branch#toggle">
          <div data-branch-target="dropdown" style="display: none;">
            <input data-branch-target="searchInput"
                   type="text"
                   placeholder="Search branches..."
                   data-action="input->branch#search keydown->branch#handleKeydown">
            <div data-branch-target="list"></div>
          </div>
        </div>
      `;

      application = setupDOMWithControllers(html, {
        branch: BranchController,
      });


      // Wait for controller to connect
      await waitForDOM(10);
const element = document.querySelector('[data-controller="branch"]');
      controller = application.getControllerForElementAndIdentifier(element, 'branch');

      // Open dropdown first
      const input = document.querySelector('[data-branch-target="input"]');
      simulateClick(input);
      await waitForDOM(10);

      searchInput = document.querySelector('[data-branch-target="searchInput"]');
    });

    it('should filter branches based on search query', async () => {
      simulateInput(searchInput, 'feature');
      await waitForDOM(10);

      const list = document.querySelector('[data-branch-target="list"]');
      const branchItems = list.querySelectorAll('.branch-item');

      expect(branchItems).toHaveLength(2);
      expect(branchItems[0].dataset.branch).toBe('feature/auth');
      expect(branchItems[1].dataset.branch).toBe('feature/ui');
    });

    it('should show no results message when no matches found', async () => {
      simulateInput(searchInput, 'nonexistent');
      await waitForDOM(10);

      const list = document.querySelector('[data-branch-target="list"]');
      const noResults = list.querySelector('.no-results');

      expect(noResults).toBeTruthy();
      expect(noResults.textContent).toBe('No branches found');
    });

    it('should reset to all branches when search is cleared', async () => {
      // First filter
      simulateInput(searchInput, 'feature');
      await waitForDOM(10);

      let branchItems = document.querySelectorAll('.branch-item');
      expect(branchItems).toHaveLength(2);

      // Clear search
      simulateInput(searchInput, '');
      await waitForDOM(10);

      branchItems = document.querySelectorAll('.branch-item');
      expect(branchItems).toHaveLength(4); // All except current branch 'main'
    });
  });

  describe('branch selection', () => {
    let controller;

    beforeEach(async () => {
      const branches = ['main', 'feature/test', 'develop'];
      const html = `
        <div data-controller="branch"
             data-branch-branches-value='${JSON.stringify(branches)}'
             data-branch-current-value="main"
             data-branch-selected-value="develop">
          <input data-branch-target="input" type="text" readonly data-action="click->branch#toggle">
          <div data-branch-target="dropdown" style="display: none;">
            <input data-branch-target="searchInput" type="text">
            <div data-branch-target="list"></div>
          </div>
        </div>
      `;

      application = setupDOMWithControllers(html, {
        branch: BranchController,
      });


      // Wait for controller to connect
      await waitForDOM(10);
const element = document.querySelector('[data-controller="branch"]');
      controller = application.getControllerForElementAndIdentifier(element, 'branch');

      // Open dropdown
      const input = document.querySelector('[data-branch-target="input"]');
      simulateClick(input);
      await waitForDOM(10);
    });

    it('should select branch when clicked', async () => {
      const list = document.querySelector('[data-branch-target="list"]');
      const branchItem = list.querySelector('[data-branch="feature/test"]');

      simulateClick(branchItem);
      await waitForDOM(10);

      // Should update input value
      const input = document.querySelector('[data-branch-target="input"]');
      expect(input.value).toBe('feature/test');
      expect(input.title).toBe('feature/test');

      // Should close dropdown
      const dropdown = document.querySelector('[data-branch-target="dropdown"]');
      expect(dropdown.style.display).toBe('none');
      expect(controller.isOpen).toBe(false);

      // Should post message to VSCode
      expect(mockVSCode.postMessage).toHaveBeenCalledWith({
        command: 'changeBranch',
        data: { baseBranch: 'feature/test' }
      });
    });

    it('should update selected value when branch is selected', async () => {
      const list = document.querySelector('[data-branch-target="list"]');
      const branchItem = list.querySelector('[data-branch="feature/test"]');

      simulateClick(branchItem);
      await waitForDOM(10);

      expect(controller.selectedValue).toBe('feature/test');
    });
  });

  describe('utility methods', () => {
    it('should truncate branch names correctly', async () => {
      const html = `<div data-controller="branch"></div>`;
      application = setupDOMWithControllers(html, {
        branch: BranchController,
      });


      // Wait for controller to connect
      await waitForDOM(10);
const element = document.querySelector('[data-controller="branch"]');
      await waitForDOM(10);
      const controller = application.getControllerForElementAndIdentifier(element, 'branch');

      // Short name should not be truncated
      expect(controller.truncateMiddle('main')).toBe('main');

      // Long name should be truncated
      const longName = 'feature/very-long-branch-name-that-exceeds-limit';
      const truncated = controller.truncateMiddle(longName, 30);
      expect(truncated).toBe('feature/very-l...exceeds-limit');
      expect(truncated.length).toBeLessThanOrEqual(30);
    });
  });
});
