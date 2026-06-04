class RelativePattern {
  constructor(base, pattern) {
    this.base = base;
    this.pattern = pattern;
  }
}

const createFileSystemWatcher = jest.fn(pattern => {
  const createEventDisposable = eventName => {
    const disposable = { dispose: jest.fn() };
    watcher.__eventDisposables[eventName] = disposable;
    return disposable;
  };
  const watcher = {
    pattern,
    __eventDisposables: {},
    onDidCreate: jest.fn(handler => {
      watcher.__onDidCreate = handler;
      return createEventDisposable('onDidCreate');
    }),
    onDidChange: jest.fn(handler => {
      watcher.__onDidChange = handler;
      return createEventDisposable('onDidChange');
    }),
    onDidDelete: jest.fn(handler => {
      watcher.__onDidDelete = handler;
      return createEventDisposable('onDidDelete');
    }),
    dispose: jest.fn(),
  };

  return watcher;
});

const vscode = {
  commands: {
    registerCommand: jest.fn((_command, callback) => ({ callback, dispose: jest.fn() })),
    executeCommand: jest.fn(),
  },
  workspace: {
    workspaceFolders: [
      {
        uri: { fsPath: '/mock/workspace' },
      },
    ],
    createFileSystemWatcher,
    getConfiguration: jest.fn(() => ({
      get: jest.fn((_key, defaultValue) => defaultValue),
    })),
    openTextDocument: jest.fn(),
  },
  window: {
    createWebviewPanel: jest.fn(() => {
      const panel = {
        webview: {
          html: '',
          postMessage: jest.fn(),
          onDidReceiveMessage: jest.fn(),
          asWebviewUri: jest.fn(uri => uri),
        },
        onDidDispose: jest.fn(handler => {
          panel.__onDidDispose = handler;
          return { dispose: jest.fn() };
        }),
        dispose: jest.fn(() => {
          panel.__onDidDispose?.();
        }),
      };
      return panel;
    }),
    showErrorMessage: jest.fn(),
    showInformationMessage: jest.fn(),
    showTextDocument: jest.fn(),
  },
  Uri: {
    joinPath: jest.fn((base, ...paths) => ({
      ...base,
      path: [base?.path, ...paths].filter(Boolean).join('/'),
      fsPath: [base?.fsPath, ...paths].filter(Boolean).join('/'),
      toString: () => [base?.path || base?.fsPath, ...paths].filter(Boolean).join('/'),
    })),
    file: jest.fn(fsPath => ({ fsPath, path: fsPath, toString: () => fsPath })),
  },
  RelativePattern,
  Position: jest.fn(),
  Selection: jest.fn(),
  Range: jest.fn(),
  ViewColumn: {
    One: 1,
  },
  ExtensionMode: {
    Test: 1,
  },
  cursor: {
    mcp: {
      registerServer: jest.fn(),
      unregisterServer: jest.fn(),
    },
  },
};

module.exports = vscode;
