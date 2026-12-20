import { safeStringify } from '../common/utils';

function logToBackend(level: string, message: string) {
  window.electron.ipcRenderer.sendMessage('log', level, message);
}

const logQueue: { level: string; message: string }[] = [];
const logInterval = 100; // 每隔100毫秒处理一次队列

// 定期处理队列中的日志消息
setInterval(() => {
  if (logQueue.length > 0) {
    const logItem = logQueue.shift();
    if (logItem) {
      logToBackend(logItem.level, logItem.message);
    }
  }
}, logInterval);

function enqueueLog(level: string, message: string) {
  logQueue.push({ level, message });
}

const originalConsoleLog = console.log;
const originalConsoleError = console.error;
const originalConsoleWarn = console.warn;

console.log = (...args) => {
  originalConsoleLog(...args);
  enqueueLog(
    'info',
    `[MAIN] ${args.map((a) => (typeof a === 'object' ? safeStringify(a) : a)).join(' ')}`,
  );
};

console.error = (...args) => {
  originalConsoleError(...args);
  enqueueLog(
    'error',
    `[MAIN] ${args.map((a) => (typeof a === 'object' ? safeStringify(a) : a)).join(' ')}`,
  );
};

console.warn = (...args) => {
  originalConsoleWarn(...args);
  enqueueLog(
    'warn',
    `[MAIN] ${args.map((a) => (typeof a === 'object' ? safeStringify(a) : a)).join(' ')}`,
  );
};
