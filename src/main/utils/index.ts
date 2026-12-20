import fs from 'fs';
import os from 'os';
import path from 'path';
import socketIo from 'socket.io';
import { URL } from 'url';
import axios from 'axios';
import { promisify } from 'util';
import * as crypto from 'crypto';

export const fsExists = promisify(fs.exists);
export const fsWriteFile = promisify(fs.writeFile);

export function resolveHtmlPath(htmlFileName: string) {
  if (process.env.NODE_ENV === 'development') {
    const port = process.env.PORT || 1212;
    const url = new URL(`http://localhost:${port}`);
    url.pathname = htmlFileName;
    return url.href;
  }
  return `file://${path.resolve(__dirname, '../renderer/', htmlFileName)}`;
}

export const getTempPath = () => {
  const tempDir = os.tmpdir();
  const logDir = path.join(tempDir, 'chatgpt-on-cs');
  if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir);
  }
  return logDir;
};

export const isValidImageFile = (filePath: string): boolean => {
  const validExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.bmp'];
  const ext = path.extname(filePath).toLowerCase();
  return validExtensions.includes(ext);
};

export const downloadImage = async (url: string): Promise<string> => {
  const urlHash = crypto.createHash('md5').update(url).digest('hex');
  const ext = path.extname(url).toLowerCase();
  const fileName = `${urlHash}${ext}`;
  const filePath = path.join(getTempPath(), fileName);

  // 检查文件是否已经存在
  if (await fsExists(filePath)) {
    return filePath;
  }

  // 文件不存在，下载并保存
  try {
    const response = await axios.get(url, { responseType: 'arraybuffer' });
    const buffer = Buffer.from(response.data, 'binary');
    await fsWriteFile(filePath, buffer);
    return filePath;
  } catch (error) {
    throw new Error(`Failed to download image: ${error}`);
  }
};

export async function emitAndWait<T>(
  io: socketIo.Server,
  event: string,
  data?: any,
  timeout: number = 5000,
): Promise<T> {
  let response;
  if (data === undefined) {
    response = await io.timeout(timeout).emitWithAck(event);
  } else {
    response = await io.timeout(timeout).emitWithAck(event, data);
  }

  // 判断是否是 Array
  if (Array.isArray(response) && response.length === 1) {
    if (typeof response[0] === 'undefined') {
      return {} as T;
    }

    // 如果 response[0] 也是数组，那么直接返回
    if (Array.isArray(response[0])) {
      return response[0] as T;
    }

    if (typeof response[0] === 'string') {
      const obj = JSON.parse(response[0]);
      if (obj.error) {
        throw new Error(obj.error);
      }

      return obj;
    }

    const obj = response[0];
    // 检查返回的对象是否包含 error
    if (obj.error) {
      throw new Error(obj.error);
    }

    return obj;
  }

  // 判断是否是字符串
  if (typeof response === 'string') {
    const obj = JSON.parse(response);
    if (obj.error) {
      throw new Error(obj.error);
    }
    return obj;
  }

  return response;
}

// 随机生成一个字符串
export function randomString(length: number): string {
  const chars =
    '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let result = '';
  for (let i = length; i > 0; --i) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}
