import fs from 'fs';
import path from 'path';
import Winreg from 'winreg';
import { execSync, exec } from 'child_process';
import { Page } from 'playwright';
import axios from 'axios';
import { clipboard, nativeImage } from 'electron';
import * as Jimp from 'jimp';
import { promisify } from 'util';
import { getTempPath } from '..';

const execAsync = promisify(exec);

export async function getChromePath(): Promise<string | null> {
  const normalize = (p?: string | null): string | null => {
    if (!p) return null;
    const cleaned = p.trim().replace(/^"+|"+$/g, '').trim();
    if (!cleaned) return null;
    try {
      return fs.existsSync(cleaned) ? cleaned : null;
    } catch {
      return null;
    }
  };

  const which = (cmd: string): string | null => {
    try {
      const result = execSync(`where ${cmd}`, { stdio: 'pipe' });
      const first = result.toString().trim().split(/\r?\n/)[0]?.trim();
      return normalize(first);
    } catch {
      return null;
    }
  };

  // 1) PATH
  const fromPath =
    which('chrome') ||
    which('chromium') ||
    which('google-chrome') ||
    which('google-chrome-stable');
  if (fromPath) return fromPath;

  // 2) 常见安装路径（最可靠）
  const commonPaths = [
    path.join(
      process.env['PROGRAMFILES'] || 'C:\\Program Files',
      'Google',
      'Chrome',
      'Application',
      'chrome.exe',
    ),
    path.join(
      process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)',
      'Google',
      'Chrome',
      'Application',
      'chrome.exe',
    ),
    path.join(
      process.env['LOCALAPPDATA'] || '',
      'Google',
      'Chrome',
      'Application',
      'chrome.exe',
    ),
  ];
  for (const p of commonPaths) {
    const valid = normalize(p);
    if (valid) return valid;
  }

  // 3) 注册表兜底
  const readReg = (hive: any): Promise<string | null> =>
    new Promise((resolve) => {
      try {
        const key = new Winreg({
          hive,
          key: '\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\chrome.exe',
        });
        key.get('', (err: any, result: any) => {
          resolve(err || !result?.value ? null : normalize(result.value));
        });
      } catch {
        resolve(null);
      }
    });

  return (await readReg(Winreg.HKCU)) || (await readReg(Winreg.HKLM));
}

async function readVersionFromCmd(
  cmd: string,
  pattern: RegExp,
): Promise<string | null> {
  try {
    const { stdout } = await execAsync(cmd, { shell: 'powershell.exe' });
    const match = stdout.match(pattern);
    return match ? match[0] : null;
  } catch {
    return null;
  }
}

export async function getChromeVersion(): Promise<string | null> {
  try {
    const chromePath = await getChromePath();
    if (!chromePath) {
      return null;
    }

    const commands = [
      `(Get-Item -Path "${chromePath}").VersionInfo.FileVersion`,
      `(Get-ItemProperty -Path "Registry::HKCU\\SOFTWARE\\Google\\Chrome\\BLBeacon").version`,
      `(Get-ItemProperty -Path "Registry::HKLM\\SOFTWARE\\Wow6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Google Chrome").version`,
    ];

    const pattern = /\d+\.\d+\.\d+/;

    const firstHitTemplate = `$tmp = {expression}; if ($tmp) {echo $tmp; Exit;};`;
    const script = `$ErrorActionPreference='silentlycontinue'; ${commands
      .map((e) => firstHitTemplate.replace('{expression}', e))
      .join(' ')}`;

    const version = await readVersionFromCmd(script, pattern);
    return version;
  } catch (error) {
    console.error(`Failed to get Chrome version: `, error);
    return null;
  }
}

export async function checkChromePath(chromePath: string): Promise<boolean> {
  // 检查文件名是否是 chrome.exe
  if (!chromePath.toLowerCase().endsWith('chrome.exe')) {
    return false;
  }

  // 根据路径检查 chrome 是否是合法的 chrome 可执行文件
  const commands = [`(Get-Item -Path "${chromePath}").VersionInfo.FileVersion`];

  const pattern = /\d+\.\d+\.\d+/;

  const firstHitTemplate = `$tmp = {expression}; if ($tmp) {echo $tmp; Exit;};`;
  const script = `$ErrorActionPreference='silentlycontinue'; ${commands
    .map((e) => firstHitTemplate.replace('{expression}', e))
    .join(' ')}`;

  try {
    const version = await readVersionFromCmd(script, pattern);
    return version !== null;
  } catch (error) {
    console.error(`Failed to check Chrome path: `, error);
    return false;
  }
}

export function matcheTargetUrl(
  targetUrl: string,
  currentUrl: string,
): boolean {
  /**
   * 检查当前URL是否匹配目标URL模式。
   *
   * @param targetUrl - 要匹配的目标URL
   * @param currentUrl - 当前要检查的URL
   * @return - 如果当前URL匹配目标URL，则返回true，否则返回false
   */

  function normalizePath(pp: string): string {
    return pp !== '/' ? pp.replace(/\/+$/, '') : pp;
  }

  // eslint-disable-next-line no-param-reassign
  targetUrl = normalizePath(targetUrl);
  // eslint-disable-next-line no-param-reassign
  currentUrl = normalizePath(currentUrl);

  // 将简单通配符模式转换为正则表达式
  const regexPattern = targetUrl.replace(/\*/g, '.*');
  const regex = new RegExp(`^${regexPattern}$`);

  // 检查当前URL是否匹配
  return regex.test(currentUrl);
}

const fileExists = async (filePath: string): Promise<boolean> => {
  try {
    await fs.promises.access(filePath);
    return true;
  } catch {
    return false;
  }
};

const downloadFile = async (url: string, outputPath: string): Promise<void> => {
  const response = await axios.get(url, { responseType: 'stream' });
  const writer = fs.createWriteStream(outputPath);
  response.data.pipe(writer);

  return new Promise((resolve, reject) => {
    writer.on('finish', resolve);
    writer.on('error', reject);
  });
};

export async function uploadFile(
  page: Page,
  selector: string,
  filePath: string,
): Promise<void> {
  // 先检查 selector 是否存在
  const element = await page.$(selector);
  if (!element) {
    throw new Error(`找不到文件上传按钮`);
  }

  let isUrl = false;

  // 检查是否是有效的 URL
  if (checkHasHttpPrefix(filePath)) {
    isUrl = true;
  } else {
    isUrl = false;
  }

  if (isUrl) {
    const tempFilePath = `${getTempPath()}/tmpdir`;
    if (!fs.existsSync(tempFilePath)) {
      fs.mkdirSync(tempFilePath);
    }

    await downloadFile(filePath, tempFilePath);

    // 设置下载的文件
    await page.setInputFiles(selector, tempFilePath);
  } else {
    // 检查本地文件是否存在
    const fullPath = path.resolve(filePath);
    const exists = await fileExists(fullPath);

    if (!exists) {
      throw new Error(`文件不存在: ${fullPath}`);
    }

    // 设置本地文件
    await page.setInputFiles(selector, fullPath);
  }
}

/**
 * 检查URL是否包含HTTP或HTTPS前缀。
 *
 * @param url 要检查的URL字符串
 * @returns 如果URL包含HTTP或HTTPS前缀，则返回true，否则返回false
 */
export function checkHasHttpPrefix(url: string): boolean {
  return url.startsWith('http://') || url.startsWith('https://');
}

/**
 * 从网络复制图片到剪贴板。
 *
 * @param imageUrl 要复制的图片的URL
 */
export async function copyHttpImageToClipboard(
  imageUrl: string,
): Promise<void> {
  try {
    const response = await axios.get(imageUrl, { responseType: 'arraybuffer' });

    const image = await Jimp.read(response.data); // 从网络数据创建图片
    const buffer = await image.getBufferAsync(Jimp.MIME_BMP); // 转换为BMP格式

    const nativeImg = nativeImage.createFromBuffer(buffer);
    clipboard.writeImage(nativeImg);
  } catch (error) {
    throw new Error(`复制图片到剪贴板失败: ${error}`);
  }
}

/**
 * 从本地路径复制图片到剪贴板。
 *
 * @param imagePath 本地图片的路径
 */
export async function copyImageToClipboard(imagePath: string): Promise<void> {
  try {
    const image = await Jimp.read(imagePath); // 打开图片
    const buffer = await image.getBufferAsync(Jimp.MIME_BMP); // 转换为BMP格式
    // 将 Buffer 转换为 NativeImage
    const nativeImg = nativeImage.createFromBuffer(buffer);
    clipboard.writeImage(nativeImg);
  } catch (error) {
    throw new Error(`复制图片到剪贴板失败: ${error}`);
  }
}
