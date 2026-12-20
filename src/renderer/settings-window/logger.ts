import { safeStringify } from '../common/utils';

function sLogToBackend(level: string, message: string) {
  window.electron.ipcRenderer.sendMessage('log', level, message);
}

const sLogQueue: { level: string; message: string }[] = [];
const sLogInterval = 100; // 每隔100毫秒处理一次队列

// 定期处理队列中的日志消息
setInterval(() => {
  if (sLogQueue.length > 0) {
    const logItem = sLogQueue.shift();
    if (logItem) {
      sLogToBackend(logItem.level, logItem.message);
    }
  }
}, sLogInterval);

function sEnqueueLog(level: string, message: string) {
  sLogQueue.push({ level, message });
}

const sOriginalConsoleLog = console.log;
const sOriginalConsoleError = console.error;
const sOriginalConsoleWarn = console.warn;

console.log = (...args) => {
  sOriginalConsoleLog(...args);
  sEnqueueLog(
    'info',
    `[SETTINGS] ${args.map((a) => (typeof a === 'object' ? safeStringify(a) : a)).join(' ')}`,
  );
};

console.error = (...args) => {
  sOriginalConsoleError(...args);
  sEnqueueLog(
    'error',
    `[SETTINGS] ${args.map((a) => (typeof a === 'object' ? safeStringify(a) : a)).join(' ')}`,
  );
};

console.warn = (...args) => {
  sOriginalConsoleWarn(...args);
  sEnqueueLog(
    'warn',
    `[SETTINGS] ${args.map((a) => (typeof a === 'object' ? safeStringify(a) : a)).join(' ')}`,
  );
};
