/**
 * Storage abstraction - decouples services from VSCode
 * Services depend on this interface, not vscode.ExtensionContext
 */
export interface StorageProvider {
  /**
   * Get a value from persistent storage
   */
  get<T>(key: string): T | undefined;

  /**
   * Update a value in persistent storage
   */
  update(key: string, value: any): Promise<void> | void;
}

/**
 * VSCode implementation of StorageProvider
 */
export class VSCodeStorageProvider implements StorageProvider {
  constructor(
    private globalState: {
      get<T>(key: string): T | undefined;
      update(key: string, value: any): void;
    }
  ) {}

  get<T>(key: string): T | undefined {
    return this.globalState.get<T>(key);
  }

  update(key: string, value: any): void {
    this.globalState.update(key, value);
  }
}

/**
 * File-based implementation for standalone environments
 */
export class FileStorageProvider implements StorageProvider {
  private storage = new Map<string, any>();
  private storageFile: string;

  constructor(workspaceRoot: string, extensionPath?: string) {
    // Import WorkspaceHashGenerator to create unique filename
    const { WorkspaceHashGenerator } = require('../../shared/WorkspaceHashGenerator');
    const filename = WorkspaceHashGenerator.generateStorageFilename(workspaceRoot);
    this.storageFile = `${workspaceRoot}/.vscode/${filename}`;
    this.loadStorage();
  }

  get<T>(key: string): T | undefined {
    // Always reload from file to ensure fresh data
    this.loadStorage();

    return this.storage.get(key) as T;
  }

  async update(key: string, value: any): Promise<void> {
    this.storage.set(key, value);
    await this.saveStorage();
  }

  private loadStorage(): void {
    try {
      const fs = require('fs');
      if (fs.existsSync(this.storageFile)) {
        const data = JSON.parse(fs.readFileSync(this.storageFile, 'utf8'));
        this.storage = new Map(Object.entries(data));
      }
    } catch (error) {
      // If loading fails, start with empty storage
      console.warn('[FileStorageProvider] Failed to load storage:', error);
    }
  }

  private async saveStorage(): Promise<void> {
    try {
      const fs = require('fs');
      const path = require('path');

      // Ensure .vscode directory exists
      const dir = path.dirname(this.storageFile);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      // Save storage as JSON
      const data = Object.fromEntries(this.storage);
      fs.writeFileSync(this.storageFile, JSON.stringify(data, null, 2));
    } catch (error) {
      console.error('[FileStorageProvider] Failed to save storage:', error);
    }
  }
}
