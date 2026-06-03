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
    global.window.localStorage.clear();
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
      expect(input.value).toBe(longBranchName);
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

  describe('commit selection', () => {
    let controller, input;

    beforeEach(async () => {
      const branches = ['main', 'feature/test'];
      const commits = [
        {
          hash: 'abc123def4567890',
          shortHash: 'abc123d',
          subject: 'Add commit compare support',
        },
      ];
      const html = `
        <div data-controller="branch"
             data-branch-branches-value='${JSON.stringify(branches)}'
             data-branch-commits-value='${JSON.stringify(commits)}'
             data-branch-current-value="feature/test"
             data-branch-selected-value="main">
          <input data-branch-target="input" type="text" readonly data-action="click->branch#toggle">
          <div data-branch-target="dropdown" style="display: none;">
            <div class="compare-mode-toggle">
              <button type="button"
                      class="compare-mode-button active"
                      data-mode="branch"
                      data-action="click->branch#setMode">Branches</button>
              <button type="button"
                      class="compare-mode-button"
                      data-mode="commit"
                      data-action="click->branch#setMode">Commits</button>
            </div>
            <input data-branch-target="searchInput"
                   type="text"
                   data-action="input->branch#search keydown->branch#handleKeydown">
            <div data-branch-target="list"></div>
          </div>
        </div>
      `;

      application = setupDOMWithControllers(html, {
        branch: BranchController,
      });

      await waitForDOM(10);
      const element = document.querySelector('[data-controller="branch"]');
      controller = application.getControllerForElementAndIdentifier(element, 'branch');
      input = document.querySelector('[data-branch-target="input"]');
      simulateClick(input);
      await waitForDOM(10);
      simulateClick(document.querySelector('[data-mode="commit"]'));
      await waitForDOM(10);
    });

    it('should default to branch search before the commit toggle is selected', async () => {
      global.window.localStorage.clear();

      const branches = ['main', 'feature/test'];
      const commits = [
        {
          hash: 'abc123def4567890',
          shortHash: 'abc123d',
          subject: 'Add commit compare support',
        },
      ];
      const html = `
        <div data-controller="branch"
             data-branch-branches-value='${JSON.stringify(branches)}'
             data-branch-commits-value='${JSON.stringify(commits)}'
             data-branch-current-value="feature/test"
             data-branch-selected-value="main">
          <input data-branch-target="input" type="text" readonly data-action="click->branch#toggle">
          <div data-branch-target="dropdown" style="display: none;">
            <div class="compare-mode-toggle">
              <button type="button"
                      class="compare-mode-button active"
                      data-mode="branch"
                      data-action="click->branch#setMode">Branches</button>
              <button type="button"
                      class="compare-mode-button"
                      data-mode="commit"
                      data-action="click->branch#setMode">Commits</button>
            </div>
            <input data-branch-target="searchInput"
                   type="text"
                   data-action="input->branch#search keydown->branch#handleKeydown">
            <div data-branch-target="list"></div>
          </div>
        </div>
      `;

      application.stop();
      application = setupDOMWithControllers(html, {
        branch: BranchController,
      });

      await waitForDOM(10);
      const defaultInput = document.querySelector('[data-branch-target="input"]');
      simulateClick(defaultInput);
      await waitForDOM(10);

      expect(document.querySelector('.commit-item')).toBeNull();
      expect(document.querySelector('[data-mode="branch"]').classList.contains('active')).toBe(true);
      expect(document.querySelector('[data-branch-target="searchInput"]').placeholder).toBe(
        'Search branches...'
      );
    });

    it('should reopen in commit mode after commit mode was selected', async () => {
      const html = document.body.innerHTML;

      application.stop();
      application = setupDOMWithControllers(html, {
        branch: BranchController,
      });

      await waitForDOM(10);
      const reopenedInput = document.querySelector('[data-branch-target="input"]');
      simulateClick(reopenedInput);
      await waitForDOM(10);

      expect(document.querySelector('.commit-item')).toBeTruthy();
      expect(document.querySelector('[data-mode="commit"]').classList.contains('active')).toBe(
        true
      );
      expect(document.querySelector('[data-mode="branch"]').classList.contains('active')).toBe(
        false
      );
      expect(document.querySelector('[data-branch-target="searchInput"]').placeholder).toBe(
        'Search commits...'
      );
    });

    it('should reopen in branch mode after branch mode was selected', async () => {
      simulateClick(document.querySelector('[data-mode="branch"]'));
      await waitForDOM(10);
      const html = document.body.innerHTML;

      application.stop();
      application = setupDOMWithControllers(html, {
        branch: BranchController,
      });

      await waitForDOM(10);
      const reopenedInput = document.querySelector('[data-branch-target="input"]');
      simulateClick(reopenedInput);
      await waitForDOM(10);

      expect(document.querySelector('.commit-item')).toBeNull();
      expect(document.querySelector('[data-mode="branch"]').classList.contains('active')).toBe(
        true
      );
      expect(document.querySelector('[data-mode="commit"]').classList.contains('active')).toBe(
        false
      );
      expect(document.querySelector('[data-branch-target="searchInput"]').placeholder).toBe(
        'Search branches...'
      );
    });

    it('should render commit choices with labels that distinguish them from branches', async () => {
      const list = document.querySelector('[data-branch-target="list"]');
      const commitItem = list.querySelector('.commit-item');

      expect(commitItem).toBeTruthy();
      expect(commitItem.dataset.type).toBe('commit');
      expect(commitItem.dataset.value).toBe('abc123def4567890');
      expect(commitItem.title).toBe('abc123d - Add commit compare support');
      expect(commitItem.textContent).toContain('abc123d');
      expect(commitItem.querySelector('.compare-type-badge').textContent).toBe('commit');
    });

    it('should search commit hashes and subjects', async () => {
      const searchInput = document.querySelector('[data-branch-target="searchInput"]');

      expect(searchInput.placeholder).toBe('Search commits...');
      simulateInput(searchInput, 'compare support');
      await waitForDOM(10);

      const items = document.querySelectorAll('.branch-item');
      expect(items).toHaveLength(1);
      expect(items[0].dataset.type).toBe('commit');
    });

    it('should post a typed commit comparison message when a commit is selected', async () => {
      const commitItem = document.querySelector('.commit-item');

      simulateClick(commitItem);
      await waitForDOM(10);

      expect(controller.selectedValue).toBe('abc123def4567890');
      expect(input.value).toBe('abc123d - Add commit compare support');
      expect(input.title).toBe('abc123d - Add commit compare support');
      expect(mockVSCode.postMessage).toHaveBeenCalledWith({
        command: 'changeBranch',
        data: { compareType: 'commit', commitHash: 'abc123def4567890' },
      });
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
