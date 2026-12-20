import fs from 'fs';
import path from 'path';
import type ProtocolProxyApi from 'devtools-protocol/types/protocol-proxy-api';
import { JSDOM } from 'jsdom';
import axios from 'axios';
import { getTempPath } from '..';

export class DOMUtils {
  static async getRootNodeId(DOM: ProtocolProxyApi.DOMApi): Promise<number> {
    const {
      root: { nodeId },
    } = await DOM.getDocument({ depth: -1 });

    return nodeId;
  }

  static async querySelector(
    DOM: ProtocolProxyApi.DOMApi,
    selector: string,
  ): Promise<number[]> {
    const rootNodeId = await this.getRootNodeId(DOM);
    const { nodeIds } = await DOM.querySelectorAll({
      nodeId: rootNodeId,
      selector,
    });
    return nodeIds;
  }

  static async querySelectorFromParent(
    DOM: ProtocolProxyApi.DOMApi,
    parentId: number,
    selector: string,
  ): Promise<number[]> {
    const { nodeIds } = await DOM.querySelectorAll({
      nodeId: parentId,
      selector,
    });
    return nodeIds;
  }

  static async elementExistsFromParent(
    DOM: ProtocolProxyApi.DOMApi,
    parentId: number,
    selector: string,
  ): Promise<boolean> {
    const nodes = await DOM.querySelectorAll({ nodeId: parentId, selector });
    return nodes.nodeIds.length > 0;
  }

  static async NodeToElement(DOM: ProtocolProxyApi.DOMApi, nodeId: number) {
    const ele = await DOM.getOuterHTML({
      nodeId,
    });
    const dom = new JSDOM(ele.outerHTML);
    return dom.window.document;
  }

  static async NodesToElements(
    DOM: ProtocolProxyApi.DOMApi,
    nodeIds: number[],
  ) {
    const elements: Document[] = [];
    for (const nodeId of nodeIds) {
      const ele = await DOM.getOuterHTML({
        nodeId,
      });
      const dom = new JSDOM(ele.outerHTML);
      elements.push(dom.window.document);
    }
    return elements;
  }

  static async elementExists(
    DOM: ProtocolProxyApi.DOMApi,
    selector: string,
  ): Promise<boolean> {
    const rootNodeId = await this.getRootNodeId(DOM);
    const nodes = await DOM.querySelectorAll({ nodeId: rootNodeId, selector });
    return nodes.nodeIds.length > 0;
  }

  static async uploadFile(
    Runtime: ProtocolProxyApi.RuntimeApi,
    DOM: ProtocolProxyApi.DOMApi,
    selector: string,
    filePath: string,
  ): Promise<void> {
    const rootNodeId = await this.getRootNodeId(DOM);
    const element = await DOM.querySelector({ nodeId: rootNodeId, selector });
    if (!element) {
      throw new Error(`找不到文件上传按钮`);
    }

    const isUrl = checkHasHttpPrefix(filePath);
    let finalFilePath: string;

    if (isUrl) {
      const tempFilePath = `${getTempPath()}/tmpdir`;
      if (!fs.existsSync(tempFilePath)) {
        fs.mkdirSync(tempFilePath);
      }
      await downloadFile(filePath, tempFilePath);
      finalFilePath = tempFilePath;
    } else {
      finalFilePath = path.resolve(filePath);
      const exists = await fileExists(finalFilePath);
      if (!exists) {
        throw new Error(`文件不存在: ${finalFilePath}`);
      }
    }

    // 读取文件内容
    const fileContent = await fs.promises.readFile(finalFilePath);
    const base64Content = fileContent.toString('base64');

    // 使用 Page.evaluateScript 模拟文件上传
    await Runtime.evaluate({
      expression: `
        (function() {
          const selector = ${JSON.stringify(selector)};
          const base64Content = ${JSON.stringify(base64Content)};
          const fileName = ${JSON.stringify(path.basename(finalFilePath))};
          
          const input = document.querySelector(selector);
          if (!input) {
            throw new Error('找不到文件上传按钮');
          }
          
          const dataTransfer = new DataTransfer();
          const file = new File([Uint8Array.from(atob(base64Content), c => c.charCodeAt(0))], fileName);
          dataTransfer.items.add(file);
          input.files = dataTransfer.files;
          
          // 触发 change 事件
          const event = new Event('change', { bubbles: true });
          input.dispatchEvent(event);
        })()
      `,
    });
  }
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

/**
 * 检查URL是否包含HTTP或HTTPS前缀。
 *
 * @param url 要检查的URL字符串
 * @returns 如果URL包含HTTP或HTTPS前缀，则返回true，否则返回false
 */
export function checkHasHttpPrefix(url: string): boolean {
  return url.startsWith('http://') || url.startsWith('https://');
}
