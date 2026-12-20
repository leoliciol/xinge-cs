/* eslint global-require: off, no-console: off, promise/always-return: off, import/prefer-default-export: off */

import path from 'path';
import { app, BrowserWindow, shell } from 'electron';
import { resolveHtmlPath } from '../../utils';

let listenWindow: BrowserWindow | null = null;

const isDebug =
  process.env.NODE_ENV === 'development' || process.env.DEBUG_PROD === 'true';

export const createWindow = async (args: string[]) => {
  if (isDebug) {
    // await installExtensions();
  }

  if (listenWindow) {
    listenWindow.focus();
    listenWindow.webContents.send('update-listen-params', args);
    return;
  }

  const RESOURCES_PATH = app.isPackaged
    ? path.join(process.resourcesPath, 'assets')
    : path.join(__dirname, '../../assets');

  const getAssetPath = (...paths: string[]): string => {
    return path.join(RESOURCES_PATH, ...paths);
  };

  const size = 400; // 设置正方形窗口的大小

  listenWindow = new BrowserWindow({
    show: false,
    width: size,
    height: size * 2,
    x: 0, // 设置窗口位置为左上角
    y: 0,
    resizable: false, // 禁止调整大小
    alwaysOnTop: true, // 始终保持在最前面
    icon: getAssetPath('icon.png'),
    webPreferences: {
      preload: app.isPackaged
        ? path.join(__dirname, 'preload.js')
        : path.join(__dirname, '../../../../.erb/dll/preload.js'),
      additionalArguments: args,
    },
  });

  listenWindow.loadURL(resolveHtmlPath('listen.html'));

  listenWindow.on('ready-to-show', () => {
    if (!listenWindow) {
      throw new Error('"listenWindow" is not defined');
    }

    listenWindow.show();
  });

  listenWindow.on('closed', () => {
    listenWindow = null;
  });

  // Open urls in the user's browser
  listenWindow.webContents.setWindowOpenHandler((edata) => {
    shell.openExternal(edata.url);
    return { action: 'deny' };
  });
};

export const closeWindow = () => {
  if (listenWindow) {
    listenWindow.close();
    listenWindow = null;
  }
};

export const getWindow = () => listenWindow;
