import {
  ipcMain,
  dialog,
  shell,
  BrowserWindow,
  app,
  Notification,
} from 'electron';
import Store from 'electron-store';
import os from 'os';
import path from 'path';
import type BackendServiceManager from './system/backend';
import { getChromeVersion } from './utils/playwright';
import { createWindow as createSettingsWindow } from './windows/settings-main';
import {
  createWindow as createListenWindow,
  closeWindow,
} from './windows/listen';
import { knowledgeService } from './backend/services/knowledgeService';

const store = new Store();

const setupIpcHandlers = (
  mainWindow: BrowserWindow,
  bsm: BackendServiceManager,
) => {
  ipcMain.on('get-env', async (event, key) => {
    event.returnValue = process.env[key];
  });

  ipcMain.on('get-port', async (event) => {
    event.returnValue = bsm.getPort();
  });

  ipcMain.on('ipc-example', async (event) => {
    const msgTemplate = (pingPong: string) => `IPC test: ${pingPong}`;
    event.reply('ipc-example', msgTemplate('pong'));
  });

  ipcMain.on('select-directory', async (event) => {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory'],
    });
    event.reply('selected-directory', result.filePaths);
  });

  ipcMain.on('select-file', async (event, args) => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters:
        args && args.filters
          ? args.filters
          : [{ name: 'All Files', extensions: ['*'] }],
    });
    event.reply('selected-file', result.filePaths);
  });

  ipcMain.on('select-exe', async (event) => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters: [{ name: 'Executable', extensions: ['exe'] }],
    });
    event.reply('selected-exe', result.filePaths);
  });

  ipcMain.on('select-image', async (event) => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters: [
        { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'gif', 'bmp'] },
      ],
    });
    event.reply('selected-image', result.filePaths);
  });

  ipcMain.on('open-directory', async (event, args) => {
    shell.openPath(args);
  });

  ipcMain.on('open-logger-folder', async () => {
    const logDir = path.join(os.tmpdir(), 'chatgpt-on-cs');

    shell.openPath(logDir);
  });

  ipcMain.on('electron-store-get', async (event, val) => {
    event.returnValue = store.get(val);
  });

  ipcMain.on('electron-store-set', async (event, key, val) => {
    store.set(key, val);
  });

  ipcMain.on('electron-store-remove', async (event, key) => {
    store.delete(key);
  });

  ipcMain.on('get-version', async (event) => {
    event.returnValue = app.getVersion();
  });

  ipcMain.on('open-url', async (event, url) => {
    shell.openExternal(url);
  });

  ipcMain.on('get-browser-version', async (event) => {
    const version = await getChromeVersion();
    event.returnValue = version;
  });

  ipcMain.on('log', async (event, level, msg) => {
    if (level === 'error') {
      console.error('[R]', msg);
    } else if (level === 'warn') {
      console.warn('[R]', msg);
    } else {
      console.log('[R]', msg);
    }
  });

  ipcMain.on('get-assets-path', async (event) => {
    const RESOURCES_PATH = app.isPackaged
      ? path.join(process.resourcesPath, 'assets')
      : path.join(__dirname, '../../assets');

    event.returnValue = RESOURCES_PATH;
  });

  ipcMain.on('notification', async (event, title, message) => {
    const notification = {
      title,
      body: message,
    };
    new Notification(notification).show();
  });

  ipcMain.on(
    'open-settings-window',
    async (event, { appId, instanceId } = {}) => {
      const args = [];

      if (appId) {
        args.push(`settings-app-id-${appId}`);
      }

      if (instanceId) {
        args.push(`settings-instance-id-${instanceId}`);
      }

      createSettingsWindow(args);
    },
  );

  ipcMain.on('open-listen-window', async (event, args) => {
    createListenWindow(args);
  });

  ipcMain.on('close-listen-window', async () => {
    closeWindow();
  });

  // 本地知识库 IPC（只新增，不改现有通道）
  ipcMain.handle('kb_getAll', async () => {
    const [facts, faqs, docs, guards, fallbacks] = await Promise.all([
      knowledgeService.getFacts(),
      knowledgeService.getFaqs(),
      knowledgeService.getDocs(),
      knowledgeService.getGuards(),
      knowledgeService.getFallbacks(),
    ]);
    return { facts, faqs, docs, guards, fallbacks };
  });
  ipcMain.handle('kb_saveFact', async (_event, fact) =>
    knowledgeService.saveFact(fact || {}),
  );
  ipcMain.handle('kb_deleteFact', async (_event, id) =>
    knowledgeService.deleteFact(Number(id)),
  );
  ipcMain.handle('kb_saveFaq', async (_event, faq) =>
    knowledgeService.saveFaq(faq || {}),
  );
  ipcMain.handle('kb_importFaq', async (_event, text) =>
    knowledgeService.importFaq(String(text || '')),
  );
  ipcMain.handle('kb_deleteFaq', async (_event, id) =>
    knowledgeService.deleteFaq(Number(id)),
  );
  ipcMain.handle('kb_saveDoc', async (_event, doc) =>
    knowledgeService.saveDoc(doc || {}),
  );
  ipcMain.handle('kb_getLogs', async (_event, limit) =>
    knowledgeService.getLogs(Number(limit) || 100),
  );
  ipcMain.handle('kb_selftest', async () => knowledgeService.selftest());
};

export default setupIpcHandlers;
