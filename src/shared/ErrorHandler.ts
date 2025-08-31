/**
 * Standardized error handling utilities for consistent error management
 * across the extension
 */

export interface ErrorContext {
  operation: string;
  component: string;
  details?: any;
}

export class ErrorHandler {
  /**
   * Handle errors with consistent logging and user notification
   */
  static handleError(error: unknown, context: ErrorContext, showToUser: boolean = true): void {
    const errorMessage = error instanceof Error ? error.message : String(error);
    const fullContext = `${context.component}.${context.operation}`;

    // Always log the full error for debugging
    console.error(`[${fullContext}] Error:`, errorMessage, {
      context,
      error,
      stack: error instanceof Error ? error.stack : undefined,
    });

    // Show user-friendly message if requested and vscode is available
    if (showToUser && ErrorHandler.isVSCodeAvailable()) {
      const userMessage = `Failed to ${context.operation.toLowerCase()}: ${errorMessage}`;
      ErrorHandler.showVSCodeError(userMessage);
    }
  }

  /**
   * Handle warnings with consistent logging
   */
  static handleWarning(message: string, context: ErrorContext, showToUser: boolean = false): void {
    const fullContext = `${context.component}.${context.operation}`;

    console.warn(`[${fullContext}] Warning:`, message, { context });

    if (showToUser && ErrorHandler.isVSCodeAvailable()) {
      ErrorHandler.showVSCodeWarning(message);
    }
  }

  /**
   * Execute an operation with standardized error handling
   */
  static async executeWithErrorHandling<T>(
    operation: () => Promise<T>,
    context: ErrorContext,
    showErrorToUser: boolean = true
  ): Promise<T | null> {
    try {
      return await operation();
    } catch (error) {
      ErrorHandler.handleError(error, context, showErrorToUser);
      return null;
    }
  }

  /**
   * Execute a synchronous operation with standardized error handling
   */
  static executeSync<T>(
    operation: () => T,
    context: ErrorContext,
    showErrorToUser: boolean = true
  ): T | null {
    try {
      return operation();
    } catch (error) {
      ErrorHandler.handleError(error, context, showErrorToUser);
      return null;
    }
  }

  /**
   * Create a standardized error context
   */
  static createContext(component: string, operation: string, details?: any): ErrorContext {
    return { component, operation, details };
  }

  /**
   * Log information with consistent formatting
   */
  static logInfo(message: string, context: ErrorContext, data?: any): void {
    const fullContext = `${context.component}.${context.operation}`;
    console.log(`[${fullContext}] ${message}`, data ? { data } : '');
  }

  /**
   * Log debug information (only in development)
   */
  static logDebug(message: string, context: ErrorContext, data?: any): void {
    if (process.env.NODE_ENV === 'development') {
      const fullContext = `${context.component}.${context.operation}`;
      console.debug(`[${fullContext}] ${message}`, data ? { data } : '');
    }
  }

  /**
   * Check if VSCode API is available (not in test environment)
   */
  private static isVSCodeAvailable(): boolean {
    try {
      // Check if we're in a test environment
      if (typeof (global as any).jest !== 'undefined' || process.env.NODE_ENV === 'test') {
        return false;
      }
      // Try to access vscode module
      require('vscode');
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Show VSCode error message
   */
  private static showVSCodeError(message: string): void {
    try {
      const vscode = require('vscode');
      vscode.window.showErrorMessage(message);
    } catch {
      // VSCode not available, ignore
    }
  }

  /**
   * Show VSCode warning message
   */
  private static showVSCodeWarning(message: string): void {
    try {
      const vscode = require('vscode');
      vscode.window.showWarningMessage(message);
    } catch {
      // VSCode not available, ignore
    }
  }
}
