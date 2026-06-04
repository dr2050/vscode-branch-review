import * as vscode from 'vscode';
import { PanelLifecycleManager } from '../src/ui/managers/PanelLifecycleManager';

describe('PanelLifecycleManager', () => {
  const context = {
    extensionUri: vscode.Uri.file('/mock/extension'),
    subscriptions: [],
  } as unknown as vscode.ExtensionContext;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('clears the current panel when VS Code disposes the webview', () => {
    const manager = new PanelLifecycleManager(context, jest.fn());
    const panel = manager.createPanel();

    expect(manager.getPanel()).toBe(panel);

    panel.dispose();

    expect(manager.getPanel()).toBeUndefined();
  });

  test('postMessage is a no-op after the panel has been disposed', () => {
    const manager = new PanelLifecycleManager(context, jest.fn());
    const panel = manager.createPanel();

    panel.dispose();
    manager.postMessage({ command: 'showError', message: 'disposed' });

    expect(panel.webview.postMessage).not.toHaveBeenCalled();
  });
});
