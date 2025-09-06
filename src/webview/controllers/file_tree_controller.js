// File Tree Controller - Handles sidebar file tree navigation
import BaseController from './base_controller.js';

export default class FileTreeController extends BaseController {
  static targets = ['overlay', 'panel', 'content'];
  static values = {
    open: Boolean
  };

    connect() {
    // Initialize closed state (default to closed)
    this.openValue = false;
    this.updateVisibility();

    // Handle escape key to close sidebar
    this.handleEscape = this.handleEscape.bind(this);
    document.addEventListener('keydown', this.handleEscape);

    // Find the toggle button in the header (it's outside this controller's element)
    this.toggleButton = document.querySelector('[data-file-tree-target="toggleBtn"]');

    // Manually bind click event to the toggle button since it's outside our element
    if (this.toggleButton) {
      this.boundToggle = this.toggle.bind(this);
      this.toggleButton.addEventListener('click', this.boundToggle);
    }
  }

  disconnect() {
    document.removeEventListener('keydown', this.handleEscape);

    // Clean up the toggle button event listener
    if (this.toggleButton && this.boundToggle) {
      this.toggleButton.removeEventListener('click', this.boundToggle);
    }
  }

  // Toggle the sidebar visibility
  toggle() {
    this.openValue = !this.openValue;
    this.updateVisibility();
  }

  // Close the sidebar
  close() {
    this.openValue = false;
    this.updateVisibility();
  }

  // Handle escape key
  handleEscape(event) {
    if (event.key === 'Escape' && this.openValue) {
      this.close();
    }
  }

    // Navigate to a specific file in the diff view
  navigateToFile(event) {
    const filePath = event.currentTarget.dataset.filePath;
    if (!filePath) return;

    // Find the file element in the diff view
    const fileElement = document.querySelector(`[data-file-file-path-value="${filePath}"]`);
    if (fileElement) {
      // Close the sidebar first
      this.close();

      // Small delay to let sidebar close animation start
      setTimeout(() => {
        // Reset all sticky file headers to their natural position before scrolling
        this.resetStickyFileHeaders();

        // Get the actual header height dynamically
        const header = document.querySelector('.br-header');
        const headerHeight = header ? header.offsetHeight + 16 : 96; // Add 16px padding for better visibility

        const elementTop = fileElement.getBoundingClientRect().top + window.pageYOffset;
        const offsetPosition = elementTop - headerHeight;

        window.scrollTo({
          top: offsetPosition,
          behavior: 'smooth'
        });

        // Add a brief highlight to the file header
        this.highlightFile(fileElement);

        // Restore sticky positioning after a short delay
        setTimeout(() => {
          this.restoreStickyFileHeaders();
        }, 500); // Wait for scroll animation to complete
      }, 100);
    }
  }

  // Update the visibility of sidebar elements
  updateVisibility() {
    if (this.hasOverlayTarget) {
      if (this.openValue) {
        this.overlayTarget.classList.add('visible');
      } else {
        this.overlayTarget.classList.remove('visible');
      }
    }

    if (this.hasPanelTarget) {
      if (this.openValue) {
        this.panelTarget.classList.add('visible');
      } else {
        this.panelTarget.classList.remove('visible');
      }
    }

    // Update toggle button appearance when open
    if (this.toggleButton) {
      if (this.openValue) {
        this.toggleButton.style.opacity = '0.7';
      } else {
        this.toggleButton.style.opacity = '1';
      }
    }
  }

  // Add a brief highlight effect to the target file
  highlightFile(fileElement) {
    const fileHeader = fileElement.closest('.br-file')?.querySelector('.br-file-header');
    if (fileHeader) {
      fileHeader.classList.add('br-file-header-highlighted');

      // Remove the highlight after a short delay
      setTimeout(() => {
        fileHeader.classList.remove('br-file-header-highlighted');
      }, 1500);
    }
  }

  // Handle open state changes
  openValueChanged() {
    this.updateVisibility();
  }

  // Reset all sticky file headers to their natural position
  resetStickyFileHeaders() {
    const fileHeaders = document.querySelectorAll('.br-file-header');
    fileHeaders.forEach(header => {
      // Store the original position value
      header.dataset.originalPosition = header.style.position || '';
      header.dataset.originalTop = header.style.top || '';

      // Temporarily disable sticky positioning
      header.style.position = 'static';
      header.style.top = 'auto';
    });
  }

  // Restore sticky positioning for all file headers
  restoreStickyFileHeaders() {
    const fileHeaders = document.querySelectorAll('.br-file-header');
    fileHeaders.forEach(header => {
      // Restore original positioning
      if (header.dataset.originalPosition) {
        header.style.position = header.dataset.originalPosition;
      } else {
        header.style.position = ''; // Let CSS take over
      }

      if (header.dataset.originalTop) {
        header.style.top = header.dataset.originalTop;
      } else {
        header.style.top = ''; // Let CSS take over
      }

      // Clean up data attributes
      delete header.dataset.originalPosition;
      delete header.dataset.originalTop;
    });
  }
}
