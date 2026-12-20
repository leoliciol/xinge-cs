/* eslint global-require: off, no-console: off, promise/always-return: off */

/**
 * This module executes inside of electron's main process. You can start
 * electron renderer process from here and communicate with the other processes
 * through IPC.
 *
 * When running `npm run build` or `npm run build:main`, this file is compiled to
 * `./src/main.js` using webpack. This gives us some performance wins.
 */
import 'source-map-support/register';
import './system/logger';
import path from 'path';
import dns from 'dns';
import { app, BrowserWindow, shell, globalShortcut, screen } from 'electron';
import MenuBuilder from './menu';
import { resolveHtmlPath } from './utils';
import bus from './utils/bus';
import setupIpcHandlers from './ipcHandlers';
import setupCron from './cron';
import BackendServiceManager from './system/backend';
import Server from './backend/backend';
import {
  getWindow as getListenWindow,
  closeWindow as closeListenWindow,
} from './windows/listen';

let mainWindow: BrowserWindow | null = null;
let backendServiceManager: BackendServiceManager | null = null;

// Electron 26(Node 18.16) fetch 需要 IPv4 优先，否则 api.deepseek.com 的 AAAA 记录会导致 fetch failed
dns.setDefaultResultOrder('ipv4first');

const stopBackendServiceManager = async () => {
  if (backendServiceManager) {
    await backendServiceManager.stop();
  }
};

// 修复 GPU process isn't usable. Goodbye. 错误
// https://learn.microsoft.com/en-us/answers/questions/1193062/how-to-fix-electron-program-gpu-process-isnt-usabl
app.commandLine.appendSwitch('no-sandbox');
app.commandLine.appendSwitch('lang', 'zh-CN');

app.on('window-all-closed', async () => {
  // Respect the OSX convention of having the application in memory even
  // after all windows have been closed
  console.log('window-all-closed');
  await stopBackendServiceManager();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', async () => {
  console.log('before-quit');
  // 注销所有快捷键
  globalShortcut.unregisterAll();

  await stopBackendServiceManager();
});

const originalUncaughtException = process.listeners('uncaughtException').pop();
process.removeAllListeners('uncaughtException');
process.on('uncaughtException', async (error, origin) => {
  console.error('An error occurred in the main process:', error);
  console.error(error.stack);
  await stopBackendServiceManager();
  originalUncaughtException?.(error, origin);
});

const gotTheLock = app.requestSingleInstanceLock();

const isDebug =
  process.env.NODE_ENV === 'development' || process.env.DEBUG_PROD === 'true';

if (isDebug) {
  require('electron-debug')();
}

// 安装开发者工具，如果网络不好，可以注释掉
// const installExtensions = async () => {
//   const installer = require('electron-devtools-installer');
//   const forceDownload = !!process.env.UPGRADE_EXTENSIONS;
//   const extensions = ['REACT_DEVELOPER_TOOLS'];

//   return installer
//     .default(
//       extensions.map((name) => installer[name]),
//       forceDownload,
//     )
//     .catch(console.log);
// };

const RESOURCES_PATH = app.isPackaged
  ? path.join(process.resourcesPath, 'assets')
  : path.join(__dirname, '../../assets');

const createWindow = async () => {
  if (isDebug) {
    // await installExtensions();
  }

  // 按当前屏幕工作区自适应，确保 1366×768 / 高 DPI 下完整显示
  const display = screen.getPrimaryDisplay();
  const scale = display.scaleFactor || 1;
  const areaW = display.workAreaSize.width / scale;
  const areaH = display.workAreaSize.height / scale;
  const winWidth = Math.max(960, Math.min(1280, areaW - 40));
  const winHeight = Math.max(600, Math.min(800, areaH - 30));

  backendServiceManager = new BackendServiceManager(
    path.join(
      RESOURCES_PATH,
      process.env.BKEXE_PATH || './backend/__main__.exe',
    ),
  );

  await backendServiceManager.start();

  const getAssetPath = (...paths: string[]): string => {
    return path.join(RESOURCES_PATH, ...paths);
  };

  mainWindow = new BrowserWindow({
    show: false,
    title: '信鸽',
    width: winWidth,
    height: winHeight,
    minWidth: 960,
    minHeight: 640,
    icon: getAssetPath('icon.png'),
    webPreferences: {
      preload: app.isPackaged
        ? path.join(__dirname, 'preload.js')
        : path.join(__dirname, '../../.erb/dll/preload.js'),
    },
  });

  if (!gotTheLock) {
    // 如果获取不到锁，说明已有一个实例在运行，直接退出
    app.quit();
    return;
  }

  setupIpcHandlers(mainWindow, backendServiceManager);
  setupCron(mainWindow, backendServiceManager);

  const server = new Server(
    backendServiceManager.getPort(),
    (channel, data) => {
      mainWindow?.webContents.send(channel, data);
      const listenWindow = getListenWindow();
      listenWindow?.webContents.send(channel, data);
    },
  );
  // 启动服务器
  server
    .start()
    .then(() => {
      console.log('Server started successfully');
    })
    .catch((err) => {
      console.error('Error starting server:', err);
    });

  mainWindow.loadURL(resolveHtmlPath('main.html'));

  mainWindow.on('ready-to-show', () => {
    if (!mainWindow) {
      throw new Error('"mainWindow" is not defined');
    }
    if (process.env.START_MINIMIZED) {
      mainWindow.minimize();
    } else {
      mainWindow.show();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
    // 确保所有窗口关闭后退出应用
    if (BrowserWindow.getAllWindows().length === 0) {
      app.quit();
    }
  });

  mainWindow.on('close', async () => {
    // 停止后台服务
    await stopBackendServiceManager();
    // 关闭所有窗口
    BrowserWindow.getAllWindows().forEach((win) => {
      if (win !== mainWindow) {
        win.close();
      }
    });
  });

  const menuBuilder = new MenuBuilder(mainWindow);
  menuBuilder.buildMenu();

  // Open urls in the user's browser
  mainWindow.webContents.setWindowOpenHandler((edata) => {
    shell.openExternal(edata.url);
    return { action: 'deny' };
  });
};

const handleOpenUrl = (url: string) => {
  const urlParams = new URLSearchParams(new URL(url).search);
  const token = urlParams.get('token');
  if (token) {
    // 获取所有窗口
    const allWindows = BrowserWindow.getAllWindows();

    // 向每个窗口发送事件
    allWindows.forEach((win) => {
      win.webContents.send('update-login-state', token);
    });
  }
};

app
  .whenReady()
  .then(async () => {
    await createWindow();

    // 注册全局 Ctrl + Alt + Q 快捷键
    const ret = globalShortcut.register('Control+Alt+Q', () => {
      console.log('Control+Alt+Q is pressed');
      bus.emit('systeam:has_paused', undefined);
      closeListenWindow();
    });

    if (!ret) {
      console.log('Registration failed');
    }

    // 检查是否注册成功
    console.log(globalShortcut.isRegistered('Control+Alt+Q')); // true

    // 检查是否已注册自定义协议处理程序
    const PROTOCOL_ID = 'lazytools';

    if (process.argv.length >= 2) {
      app.setAsDefaultProtocolClient(PROTOCOL_ID, process.execPath, [
        path.join(__dirname, '..', '..', 'dev-main.js'),
      ]);
    } else {
      app.setAsDefaultProtocolClient(PROTOCOL_ID);
    }

    if (gotTheLock) {
      // 这个事件是当应用程序已经运行时，尝试运行第二个实例时触发的
      app.on('second-instance', (event, argv) => {
        console.log('second-instance', argv);
        if (process.platform === 'win32') {
          const url = argv.find((arg) => arg.startsWith(`${PROTOCOL_ID}://`));
          if (url) handleOpenUrl(url);
        }

        if (mainWindow) {
          if (mainWindow.isMinimized()) mainWindow.restore();
          mainWindow.focus();
        }
      });
    }

    app.on('activate', () => {
      // On macOS it's common to re-create a window in the app when the
      // dock icon is clicked and there are no other windows open.
      if (mainWindow === null) createWindow();
    });
  })
  .catch(console.log);
