/**
 * Handles rendering of loading states for the review panel
 * Separated from ReviewPanel for better organization and single responsibility
 */
export class LoadingStateRenderer {
  /**
   * Generate loading HTML for the review panel
   */
  static generateLoadingHtml(currentBranch: string, baseBranch: string): string {
    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Branch Review</title>
        <style>
          /* Extension color variables */
          :root {
            --color-text-primary: #24292e;
            --color-text-secondary: #656d76;
            --color-text-muted: #8c959f;
            --color-bg-primary: #ffffff;
            --color-bg-secondary: #f6f8fa;
            --color-border-primary: #d0d7de;
            --color-border-secondary: rgba(27, 31, 36, 0.15);
            --color-accent-primary: #0969da;
            --color-accent-hover: #0550ae;
            --font-family-sans: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
          }

          body {
            font-family: var(--font-family-sans);
            color: var(--color-text-primary);
            background-color: var(--color-bg-primary);
            margin: 0;
            padding: 20px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
          }
          .loading-container {
            text-align: center;
            max-width: 500px;
          }
          .loading-spinner {
            width: 40px;
            height: 40px;
            border: 4px solid var(--color-border-secondary);
            border-top: 4px solid var(--color-accent-primary);
            border-radius: 50%;
            animation: spin 1s linear infinite;
            margin: 0 auto 20px;
          }
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
          .loading-title {
            font-size: 24px;
            font-weight: bold;
            margin-bottom: 10px;
            color: var(--color-text-primary);
          }
          .loading-subtitle {
            font-size: 16px;
            color: var(--color-text-secondary);
            margin-bottom: 20px;
          }
          .loading-status {
            font-size: 14px;
            color: var(--color-text-secondary);
            font-style: italic;
          }
        </style>
      </head>
      <body>
        <div class="loading-container">
          <div class="loading-spinner"></div>
          <div class="loading-title">Branch Review</div>
          <div class="loading-subtitle">Comparing ${currentBranch} with ${baseBranch}</div>
          <div class="loading-status" id="loading-status">Loading...</div>
        </div>

        <script>
          const vscode = acquireVsCodeApi();

          // Listen for loading status updates and error messages
          window.addEventListener('message', event => {
            const message = event.data;
            switch (message.command) {
              case 'updateLoadingStatus':
                const statusElement = document.getElementById('loading-status');
                if (statusElement) {
                  statusElement.textContent = message.message;
                }
                break;
              case 'showError':
                // Replace loading content with error message
                const container = document.querySelector('.loading-container');
                if (container) {
                  container.innerHTML = \`
                    <div style="color: #f85149; font-size: 18px; font-weight: bold; margin-bottom: 16px;">
                      ⚠️ Error
                    </div>
                    <div style="color: #656d76; font-size: 14px; line-height: 1.5; text-align: left; max-width: 400px;">
                      \${message.message}
                    </div>
                  \`;
                }
                break;
            }
          });
        </script>
      </body>
      </html>
    `;
  }
}
