// Branch Controller - Searchable compare target dropdown
import BaseController from './base_controller.js';

export default class BranchController extends BaseController {
  static compareModeStorageKey = 'branchReview.comparePickerMode';
  static selectedLabelMaxLength = 60;

  static targets = ['input', 'dropdown', 'list', 'searchInput'];
  static values = {
    branches: Array,
    commits: Array,
    selected: String,
    current: String,
  };

  // Truncate branch/commit labels in the middle for long names
  truncateMiddle(str, maxLength = 30) {
    if (str.length <= maxLength) return str;
    const start = Math.ceil(maxLength / 2) - 1;
    const end = Math.floor(maxLength / 2) - 2;
    return str.substring(0, start) + '...' + str.substring(str.length - end);
  }

  connect() {
    this.mode = this.loadPersistedMode();
    this.resetOptions();
    this.isOpen = false;
    this.highlightedIndex = -1;

    if (this.hasInputTarget && this.selectedValue) {
      const selectedOption = this.findOptionByValue(this.selectedValue);
      const selectedLabel = selectedOption ? selectedOption.label : this.selectedValue;
      this.inputTarget.value = this.truncateMiddle(
        selectedLabel,
        this.constructor.selectedLabelMaxLength
      );
      this.inputTarget.title = selectedLabel;
    }

    this.updateModeButtons();
    this.updateSearchPlaceholder();
    document.addEventListener('click', this.handleOutsideClick);
  }

  disconnect() {
    document.removeEventListener('click', this.handleOutsideClick);
  }

  toggle(event) {
    event.stopPropagation();

    if (this.isOpen) {
      this.close();
    } else {
      this.open();
    }
  }

  open() {
    this.isOpen = true;
    this.dropdownTarget.style.display = 'block';
    this.inputTarget.classList.add('active');

    setTimeout(() => {
      if (this.hasSearchInputTarget) {
        this.searchInputTarget.focus();
        this.searchInputTarget.select();
      }
    }, 50);

    this.renderBranches();
    this.updateModeButtons();
    this.updateSearchPlaceholder();
  }

  close() {
    this.isOpen = false;
    this.dropdownTarget.style.display = 'none';
    this.inputTarget.classList.remove('active');
    this.highlightedIndex = -1;

    if (this.hasSearchInputTarget) {
      this.searchInputTarget.value = '';
    }

    this.resetOptions();
  }

  setMode(event) {
    event.preventDefault();
    event.stopPropagation();

    this.mode = event.currentTarget.dataset.mode === 'commit' ? 'commit' : 'branch';
    this.persistMode(this.mode);
    if (this.hasSearchInputTarget) {
      this.searchInputTarget.value = '';
    }
    this.highlightedIndex = -1;
    this.resetOptions();
    this.updateModeButtons();
    this.updateSearchPlaceholder();
    this.renderBranches();
  }

  resetOptions() {
    this.availableOptions = this.buildAvailableOptionsForMode(this.mode);
    this.filteredOptions = this.availableOptions;
    this.filteredBranches = this.filteredOptions
      .filter(option => option.type === 'branch')
      .map(option => option.value);
  }

  search(event) {
    const query = event.target.value.toLowerCase().trim();
    this.availableOptions = this.buildAvailableOptionsForMode(this.mode);

    if (query === '') {
      this.filteredOptions = this.availableOptions;
    } else {
      this.filteredOptions = this.availableOptions.filter(option =>
        option.searchText.toLowerCase().includes(query)
      );
    }

    this.filteredBranches = this.filteredOptions
      .filter(option => option.type === 'branch')
      .map(option => option.value);
    this.highlightedIndex = this.filteredOptions.length > 0 ? 0 : -1;
    this.renderBranches();
  }

  handleKeydown(event) {
    if (!this.isOpen) return;

    switch (event.key) {
      case 'Escape':
        event.preventDefault();
        this.close();
        break;
      case 'Enter':
        event.preventDefault();
        if (this.highlightedIndex >= 0 && this.filteredOptions[this.highlightedIndex]) {
          this.selectOption(this.filteredOptions[this.highlightedIndex]);
        }
        break;
      case 'ArrowDown':
        event.preventDefault();
        this.navigateDown();
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.navigateUp();
        break;
    }
  }

  navigateDown() {
    if (this.filteredOptions.length === 0) return;
    this.highlightedIndex = Math.min(this.highlightedIndex + 1, this.filteredOptions.length - 1);
    this.renderBranches();
    this.scrollToHighlighted();
  }

  navigateUp() {
    if (this.filteredOptions.length === 0) return;
    this.highlightedIndex = Math.max(this.highlightedIndex - 1, 0);
    this.renderBranches();
    this.scrollToHighlighted();
  }

  scrollToHighlighted() {
    if (this.highlightedIndex < 0) return;
    const highlightedElement = this.listTarget.children[this.highlightedIndex];
    if (highlightedElement) {
      highlightedElement.scrollIntoView({ block: 'nearest' });
    }
  }

  buildAvailableOptionsForMode(mode) {
    return mode === 'commit' ? this.buildCommitOptions() : this.buildBranchOptions();
  }

  buildBranchOptions() {
    return (this.branchesValue || [])
      .filter(branch => branch !== this.currentValue)
      .map(branch => ({
        type: 'branch',
        value: branch,
        label: branch,
        searchText: `branch ${branch}`,
      }));
  }

  buildCommitOptions() {
    return (this.commitsValue || []).map(commit => {
      const label = `${commit.shortHash} - ${commit.subject}`;
      return {
        type: 'commit',
        value: commit.hash,
        label,
        shortHash: commit.shortHash,
        subject: commit.subject,
        searchText: `commit ${commit.hash} ${commit.shortHash} ${commit.subject}`,
      };
    });
  }

  buildAllOptions() {
    return [...this.buildBranchOptions(), ...this.buildCommitOptions()];
  }

  loadPersistedMode() {
    try {
      const persistedMode = window.localStorage?.getItem(this.constructor.compareModeStorageKey);
      return persistedMode === 'commit' ? 'commit' : 'branch';
    } catch (_error) {
      return 'branch';
    }
  }

  persistMode(mode) {
    try {
      window.localStorage?.setItem(this.constructor.compareModeStorageKey, mode);
    } catch (_error) {
      // Ignore storage failures; compare mode persistence is an enhancement.
    }
  }

  findOptionByValue(value) {
    return this.buildAllOptions().find(option => option.value === value);
  }

  updateModeButtons() {
    this.element.querySelectorAll('.compare-mode-button').forEach(button => {
      button.classList.toggle('active', button.dataset.mode === this.mode);
    });
  }

  updateSearchPlaceholder() {
    if (!this.hasSearchInputTarget) return;
    this.searchInputTarget.placeholder =
      this.mode === 'commit' ? 'Search commits...' : 'Search branches...';
  }

  selectBranchByName(branchName) {
    const option = this.findOptionByValue(branchName) || {
      type: 'branch',
      value: branchName,
      label: branchName,
    };
    this.selectOption(option);
  }

  selectOption(option) {
    this.selectedValue = option.value;
    this.inputTarget.value = this.truncateMiddle(
      option.label,
      this.constructor.selectedLabelMaxLength
    );
    this.inputTarget.title = option.label;
    this.close();

    const appController = this.application.getControllerForElementAndIdentifier(
      document.body,
      'app'
    );
    if (appController) {
      appController.showLoading();
      const targetDescription =
        option.type === 'commit' ? `commit ${option.shortHash}` : option.value;
      appController.updateLoadingStatus(`Switching to compare with ${targetDescription}...`);
    }

    if (option.type === 'commit') {
      this.postMessage('changeBranch', { compareType: 'commit', commitHash: option.value });
    } else {
      this.postMessage('changeBranch', { baseBranch: option.value });
    }
  }

  selectBranch(event) {
    const { type, value, branch } = event.currentTarget.dataset;
    const selectedValue = value || branch;
    const option = this.findOptionByValue(selectedValue) || {
      type: type || 'branch',
      value: selectedValue,
      label: selectedValue,
    };
    this.selectOption(option);
  }

  handleOutsideClick = event => {
    if (!this.element.contains(event.target)) {
      this.close();
    }
  };

  renderBranches() {
    if (!this.hasListTarget) return;

    if (!this.filteredOptions || !Array.isArray(this.filteredOptions)) {
      this.filteredOptions = [];
    }

    const html = this.filteredOptions
      .map((option, index) => this.renderOption(option, index))
      .join('');

    this.listTarget.innerHTML = html;

    if (this.filteredOptions.length === 0) {
      const noResultsText = this.mode === 'commit' ? 'No commits found' : 'No branches found';
      this.listTarget.innerHTML = `<div class="no-results">${noResultsText}</div>`;
      this.highlightedIndex = -1;
    }
  }

  renderOption(option, index) {
    const displayName = this.truncateMiddle(option.label);
    const isSelected = option.value === this.selectedValue;
    const isHighlighted = index === this.highlightedIndex;

    let cssClasses = `branch-item ${option.type}-item`;
    if (isSelected) cssClasses += ' selected';
    if (isHighlighted) cssClasses += ' highlighted';

    const branchAttribute = option.type === 'branch' ? `data-branch="${option.value}"` : '';
    const iconHtml =
      option.type === 'commit'
        ? '<span class="commit-icon">#</span>'
        : `<svg class="branch-icon" width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <path d="M9.5 3.25a2.25 2.25 0 1 1 3 2.122V6A2.5 2.5 0 0 1 10 8.5H6a1 1 0 0 0-1 1v1.128a2.251 2.251 0 1 1-1.5 0V5.372a2.25 2.25 0 1 1 1.5 0v1.836A2.493 2.493 0 0 1 6 7h4a1 1 0 0 0 1-1v-.628A2.25 2.25 0 0 1 9.5 3.25Zm-6 0a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0Zm8.25-.75a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5ZM4.25 12a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0Z"/>
          </svg>`;
    const selectedIcon = isSelected
      ? '<svg class="check-icon" width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.75.75 0 0 1 1.06-1.06L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z"/></svg>'
      : '';

    return `
      <div
        class="${cssClasses}"
        ${branchAttribute}
        data-type="${option.type}"
        data-value="${option.value}"
        data-action="click->branch#selectBranch"
        title="${option.label}"
      >
        ${iconHtml}
        <span class="branch-name">${displayName}</span>
        <span class="compare-type-badge">${option.type}</span>
        ${selectedIcon}
      </div>
    `;
  }
}
