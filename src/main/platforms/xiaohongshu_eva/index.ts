import { spawn, execSync } from 'child_process';
import { createServer } from 'net';
import CDP from 'chrome-remote-interface';
import type ProtocolProxyApi from 'devtools-protocol/types/protocol-proxy-api';
import {
  StrategyServiceStatusEnum,
  ILogger,
  IGetReplyFunc,
  IGetDefaultReplyFunc,
  StrategyInfo,
  PlatformTypeEnum,
  EnvironmentTypeEnum,
  LifecycleStateEnum,
  LogInstance,
  Context,
  MessageDTO,
  MsgTypeEnum,
  RoleTypeEnum,
} from '../../types';
import {
  CTX_PLATFORM,
  CTX_APP_NAME,
  CTX_APP_ID,
  CTX_INSTANCE_ID,
  CTX_USERNAME,
  CTX_CURRENT_GOODS,
  CTX_ORDER_STATUS,
  CTX_ORDER_ID,
} from '../../backend/constants';
import { Lifecycle } from '../base';
import { DOMUtils } from '../../utils/cdp';
import G_V from '../globalState';

export class XiaohongshuEva implements Lifecycle {
  instance_id: number = 121989;

  log: ILogger;

  client: CDP.Client;

  Runtime: ProtocolProxyApi.RuntimeApi;

  DOM: ProtocolProxyApi.DOMApi;

  Page: ProtocolProxyApi.PageApi;

  private status: LifecycleStateEnum;

  private availablePort: number;

  private targetId: string | null = null;

  static info(): StrategyInfo {
    return {
      id: 'win_xiaohongshu_eva',
      type: PlatformTypeEnum.E_COMMERCE,
      name: '小红书千帆客户端',
      avatar: 'https://www.xiaohongshu.com/favicon.ico',
      desc: '小红书Eva自动回复',
      env: EnvironmentTypeEnum.DESKTOP,
      impl: true,
      help: `# 小红书千帆客户端
千帆客户端是小红书的一款客户端，主要用于管理千帆的商品，包括商品的上架、下架、价格调整等操作。

当前懒人客服也是支持千帆客户端的，但是需要指定千帆客户端的应用地址，千帆客户端的默认地址如下：

\`\`\`
C:\\Users\\你的用户名\\AppData\\Local\\Programs\\eva
\`\`\`

![](https://image.quicktoolset.top/img202408262241595.png)

然后我们点击懒人客服的设置按钮

![](https://image.quicktoolset.top/img202408262242261.png)

如何您不知道您的客户端地址，可以找到你的应用，然后右键点击打开文件位置

![](https://image.quicktoolset.top/img202408262242389.png)

然后对这个快捷方式，再次右键点击，选择属性，找到文件的位置

![](https://image.quicktoolset.top/img202408262243387.png)

然后就可以找到你的应用的地址了`,
    };
  }

  constructor(
    instance_id: number,
    log: ILogger,
    private getReply: IGetReplyFunc,
    private getDefReply: IGetDefaultReplyFunc,
  ) {
    this.instance_id = instance_id;
    this.log = log;
    this.getReply = getReply;
    this.getDefReply = getDefReply;
    this.availablePort = 62621;
  }

  async start() {
    const maxRetries = 3;
    let retries = 0;

    this.log.debug('开始启动小红书千帆客户端...', this.getLogInstance());

    // 首次运行时初始化环境
    await this.initializeEnvironment(this.availablePort);

    while (retries < maxRetries) {
      try {
        if (G_V.status === StrategyServiceStatusEnum.STOPPED) {
          return;
        }

        // 尝试连接到已启动的应用
        this.client = await this.connectWithTimeout(this.availablePort);
        await this.setupEventListeners();

        this.status = LifecycleStateEnum.INIT;
        this.log.info('成功连接到小红书千帆客户端', this.getLogInstance());
        return;
      } catch (error: any) {
        this.log.warn(
          `无法连接到小红书千帆客户端，尝试重启应用：${error.message || error}`,
          this.getLogInstance(),
        );

        // 检查并关闭已运行的应用
        await this.closeExistingApp();

        // 重新初始化环境
        await this.initializeEnvironment(this.availablePort);

        retries++;
      }
    }

    if (retries >= maxRetries) {
      this.log.error(
        '多次尝试启动和连接小红书千帆客户端失败，请检查客户端位置是否正确或手动启动应用',
        this.getLogInstance(),
      );
    }
  }

  private async initializeEnvironment(port: number): Promise<void> {
    try {
      this.log.debug('初始化小红书千帆客户端环境...', this.getLogInstance());

      // 先尝试能否连接上，超时时间设置短一点，避免下面的进程因为端口被占用而无法启动
      try {
        await this.connectWithTimeout(port, 2000);
      } catch (error) {
        // 简单捕获异常，不做处理
      }

      if (!G_V.xiaohongshuEvaPath) {
        throw new Error('小红书千帆客户端路径未设置');
      }

      const appPath = G_V.xiaohongshuEvaPath;

      // 异步启动应用
      // const appPath =
      //   'C:\\Users\\33204\\AppData\\Local\\Programs\\eva\\小红书客服工作台.exe';
      const args = [`--remote-debugging-port=${port}`];

      const childProcess = spawn(appPath, args, {
        detached: true,
        stdio: 'ignore',
      });

      childProcess.unref();

      this.log.debug('小红书千帆客户端正在启动', this.getLogInstance());

      // 等待一段时间，让应用有机会启动
      await this.waitForTimeout(5000);

      this.log.debug('小红书千帆客户端已启动', this.getLogInstance());
    } catch (error: any) {
      this.log.error(
        `初始化千帆客户端失败：${error.message || error}`,
        this.getLogInstance(),
      );
    }
  }

  private async connectWithTimeout(
    port: number,
    timeout = 30000,
  ): Promise<CDP.Client> {
    const startTime = Date.now();

    const connectPromise = (async () => {
      while (Date.now() - startTime < timeout) {
        if (G_V.status === StrategyServiceStatusEnum.STOPPED) {
          throw new Error('服务已停止');
        }

        try {
          this.log.debug('小红书千帆客户端尝试连接....', this.getLogInstance());
          return await CDP({ port, host: 'localhost' });
        } catch (error) {
          if (Date.now() - startTime >= timeout) {
            throw new Error('连接超时');
          }
          await this.waitForTimeout(1000);
        }
      }
      throw new Error('连接超时');
    })();

    return connectPromise;
  }

  private async closeExistingApp() {
    try {
      // 使用 tasklist 命令检查应用是否正在运行
      const tasklistOutput = execSync(
        'tasklist /FI "IMAGENAME eq 小红书客服工作台.exe"',
      ).toString();

      if (tasklistOutput.includes('小红书客服工作台.exe')) {
        this.log.debug(
          '检测到小红书千帆客户端正在运行，尝试关闭...',
          this.getLogInstance(),
        );

        // 使用 taskkill 命令强制关闭应用
        execSync('taskkill /F /IM "小红书客服工作台.exe"');

        // 等待应用完全关闭
        await this.waitForTimeout(2000);

        this.log.debug('已关闭小红书千帆客户端', this.getLogInstance());
      } else {
        this.log.warn(
          '未检测到运行中的小红书千帆客户端',
          this.getLogInstance(),
        );
      }
    } catch (error: any) {
      this.log.error(
        `关闭小红书千帆客户端时出错：${error.message || error}`,
        this.getLogInstance(),
      );
    }
  }

  // eslint-disable-next-line consistent-return
  async action() {
    try {
      if (this.status === LifecycleStateEnum.START) {
        return await this.start();
      }
      if (this.status === LifecycleStateEnum.INIT) {
        return await this.init();
      }
      if (this.status === LifecycleStateEnum.RUN) {
        return await this.stepRun();
      }
      if (this.status === LifecycleStateEnum.DESTROY) {
        return await this.stop();
      }

      this.status = LifecycleStateEnum.START;
      return await this.start();
    } catch (e) {
      this.log.warn(`执行 action 时发生异常：${e}`, this.getLogInstance());
      if (e instanceof Error) {
        console.error(e.stack);
      }
    }

    this.status = LifecycleStateEnum.START;
  }

  async init(): Promise<void> {
    await this.refreshDOM();

    // 检查客户端是否登录
    // 检查到，如果有 .client-login-app  .client-login-box 则表示未登录
    this.log.debug('检查小红书客户端是否登录', this.getLogInstance());

    try {
      const isLoginBoxExists = await DOMUtils.elementExists(
        this.DOM,
        '.client-login-app .client-login-box',
      );
      if (isLoginBoxExists) {
        this.log.warn('小红书客户端未登录', this.getLogInstance());
        await this.waitForTimeout(2000);
        return;
      }

      this.status = LifecycleStateEnum.RUN;
    } catch (error: any) {
      this.log.error(
        `初始化错误 ${error.message || error}`,
        this.getLogInstance(),
      );

      this.status = LifecycleStateEnum.START;
      await this.waitForTimeout(2000);
    }
  }

  async stepRun(): Promise<void> {
    await this.refreshDOM();
    await this.handleMessages();
    await this.handleCustomersNotifications();
  }

  async handleCustomersNotifications(): Promise<void> {
    try {
      // 首先获取文档的根节点
      const { root } = await this.DOM.getDocument({});
      const newMsgTagNodes = await this.DOM.querySelectorAll({
        nodeId: root.nodeId,
        selector:
          '.farmer-chat__left #farmer-contact-list .chat-list-box .vue-recycle-scroller__item-view .avatar-tag',
      });

      // 如果没有新消息则返回
      if (newMsgTagNodes.nodeIds.length === 0) {
        return;
      }

      await this.Runtime.evaluate({
        expression:
          'document.querySelector(".farmer-chat__left #farmer-contact-list .chat-list-box .vue-recycle-scroller__item-view .avatar-tag").parentElement.click()',
      });
    } catch (e) {
      this.log.error(`处理新消息时发生异常：${e}`, this.getLogInstance());
    }
  }

  async handleMessages(): Promise<void> {
    this.log.info(
      `策略 ${XiaohongshuEva.info().name} 开始检查新消息....`,
      this.getLogInstance(),
    );

    // 首先检查能否找到中间的聊天框，如果找不到则表示没有消息
    // .msg-list-box
    const isMsgListBoxExists = await DOMUtils.elementExists(
      this.DOM,
      '.msg-list-box',
    );
    if (!isMsgListBoxExists) {
      return;
    }

    // 取得所有的消息 反转消息，因为最新的消息在最下面

    // 先通过 .farmer-chat-window .vue-recycle-scroller__item-view 查找所有的消息
    const messageNodes = (
      await DOMUtils.querySelector(
        this.DOM,
        '.farmer-chat-window .vue-recycle-scroller__item-view',
      )
    ).reverse();

    // 再使用 im-sender 先去判断是否是人类发送的消息。系统消息是没有头像的
    const firstMessage = [];
    for (const message of messageNodes) {
      const isSenderExists = await DOMUtils.elementExistsFromParent(
        this.DOM,
        message,
        '.im-sender',
      );
      if (isSenderExists) {
        firstMessage.push(message);
      }
    }

    // 如果没有消息则返回
    if (firstMessage.length === 0) {
      return;
    }

    // 检查最后一条消息是否是自己发送的，如果是则不处理
    const lastMessage = firstMessage[firstMessage.length - 1];
    // im-sender-left 和 im-sender-right 分别表示左边和右边的消息。
    const isLastMessageFromSelf = await DOMUtils.elementExistsFromParent(
      this.DOM,
      lastMessage,
      '.im-sender-right',
    );

    if (isLastMessageFromSelf) {
      return;
    }

    // 取得回复内容
    const messages = await DOMUtils.NodesToElements(this.DOM, firstMessage);

    // 再取得文本输入框
    const inputBox = await DOMUtils.querySelector(
      this.DOM,
      '.farmer-chat__center .reply-box textarea',
    );
    if (inputBox.length === 0) {
      return;
    }

    if (G_V.status === StrategyServiceStatusEnum.STOPPED) {
      return;
    }

    // 取得环境变量信息
    let ctx = this.createCtx();

    // username 信息
    const usernameNode = await DOMUtils.querySelector(
      this.DOM,
      '.current-contact .user-info .user-info-detail span',
    );
    if (usernameNode.length === 0) {
      return;
    }

    const username = await DOMUtils.NodeToElement(this.DOM, usernameNode[0]);
    ctx.set(CTX_USERNAME, (username.textContent || '').trim());

    ctx = await this.extractOrderInfo(ctx);

    const lastSomeMessages = messages.slice(-Number(G_V.contextCount));

    const exMessages: MessageDTO[] = [];
    for (const message of lastSomeMessages) {
      const role = this.checkRole(message);
      const { content, type } = this.extractContent(message);

      exMessages.push({
        sender: (username.textContent || '').trim(),
        role,
        content,
        type,
      });
    }

    // 回复消息
    const reply = await this.getReply(ctx, exMessages);
    if (reply.type === MsgTypeEnum.IMAGE) {
      try {
        await DOMUtils.uploadFile(
          this.Runtime,
          this.DOM,
          'input[type="file"]',
          reply.content,
        );

        await this.waitForTimeout(2000);

        await this.Runtime.evaluate({
          expression:
            'document.querySelector(".modal-beer-box .btn-content:nth-child(2)").click()',
        });

        await this.waitForTimeout(1500);

        return;
      } catch (e) {
        this.log.error(`发送图片失败：${e}`, this.getLogInstance());
      }
    } else if (reply.type === MsgTypeEnum.NO_REPLY) {
      return;
    }

    // 发送回复消息
    await this.typeTextIntoElement(
      '.farmer-chat__center .reply-box textarea',
      reply.content,
    );

    await this.waitForTimeout(1500);

    await this.Runtime.evaluate({
      expression:
        'document.querySelector(".farmer-chat__center .reply-box .send-btn").click()',
    });
  }

  private checkRole(message: Document): RoleTypeEnum {
    const isSenderLeft = message.querySelector('.im-sender-left');
    if (isSenderLeft) {
      return RoleTypeEnum.OTHER;
    }

    return RoleTypeEnum.SELF;
  }

  private extractContent(message: Document): {
    content: string;
    type: MsgTypeEnum;
  } {
    const contentNode = message.querySelector(
      '.msg-row [class="msg-wrap-content"] [id*="jarvis-msg-"]',
    );

    if (!contentNode) {
      return {
        content: '',
        type: MsgTypeEnum.TEXT,
      };
    }

    // 取得 data-msg-type 属性来判断消息类型
    const type = contentNode.getAttribute('data-msg-type') || MsgTypeEnum.TEXT;
    switch (type) {
      case 'text': {
        const textNode = contentNode.querySelector('span span');
        if (textNode) {
          return {
            content: textNode.textContent || '',
            type: MsgTypeEnum.TEXT,
          };
        }
        break;
      }
      case 'order': {
        const oldOrderNode = contentNode.querySelector('.old-order');
        if (oldOrderNode) {
          // .old-order span
          const val = oldOrderNode.querySelector('span');
          if (val) {
            return {
              content: val.textContent || '',
              type: MsgTypeEnum.TEXT,
            };
          }
        } else {
          // 包裹号：.header div
          // 商品名：.main .goods-name
          // 商品价格： .main .goods-price span
          // 商品状态： .main .goods-price span:nth-child(2)

          // 把上面的信息拼接成一个字符串
          const headerNode = contentNode.querySelector('.header div');
          const goodsNameNode = contentNode.querySelector('.main .goods-name');
          const goodsPriceNode = contentNode.querySelector(
            '.main .goods-price span',
          );
          const goodsStatusNode = contentNode.querySelector(
            '.main .goods-price span:nth-child(2)',
          );

          let content = '';
          if (headerNode) {
            content += `包裹号：${headerNode.textContent}\n`;
          }
          if (goodsNameNode) {
            content += `商品名：${goodsNameNode.textContent}\n`;
          }
          if (goodsPriceNode) {
            content += `商品价格：${goodsPriceNode.textContent}\n`;
          }
          if (goodsStatusNode) {
            content += `商品状态：${goodsStatusNode.textContent}\n`;
          }

          return {
            content,
            type: MsgTypeEnum.TEXT,
          };
        }

        break;
      }
      case 'urgingDelivery': {
        // 快递信息
        // 当前事件 .title
        // 内容 .content
        // 订单： .order .order-title

        const titleNode = contentNode.querySelector('.title');
        const contNode = contentNode.querySelector('.content');
        const orderNode = contentNode.querySelector('.order .order-title');

        let content = '';
        if (titleNode) {
          content += `当前事件：${titleNode.textContent}\n`;
        }
        if (contNode) {
          content += `内容：${contentNode.textContent}\n`;
        }
        if (orderNode) {
          content += `订单：${orderNode.textContent}\n`;
        }

        return {
          content,
          type: MsgTypeEnum.TEXT,
        };
      }
      case 'image': {
        const imageNode = contentNode.querySelector('img');
        if (imageNode) {
          return {
            content: imageNode.getAttribute('src') || '',
            type: MsgTypeEnum.IMAGE,
          };
        }
        break;
      }
      case 'inviteBuyCard': {
        // 邀请购买卡片 .sku-name
        const skuNameNode = contentNode.querySelector('.sku-name');
        if (skuNameNode) {
          return {
            content: `邀请购买：${skuNameNode.textContent}` || '',
            type: MsgTypeEnum.TEXT,
          };
        }
        break;
      }
      case 'orderConfirm': {
        // 订单确认
        const orderConfirmNode = contentNode.querySelector(
          '.msg-cofirm-order-card .title',
        );
        if (orderConfirmNode) {
          return {
            content: orderConfirmNode.textContent || '',
            type: MsgTypeEnum.TEXT,
          };
        }
        break;
      }
      default: {
        this.log.warn(`未知的消息类型：${type}`, this.getLogInstance());
      }
    }

    const textVal = contentNode.textContent || '';

    return {
      content: textVal,
      type: MsgTypeEnum.TEXT,
    };
  }

  async stop(): Promise<void> {
    try {
      if (this.client) {
        await this.client.close();
      }
    } catch (error: any) {
      this.log.warn(
        `关闭千帆客户端连接时发生异常：${error}`,
        this.getLogInstance(),
      );
    }
  }

  private async extractOrderInfo(ctx: Context) {
    // .farmer-chat__right .common-tab 找到当前激活的标签 .active-common-item span
    // 如果不是 订单 则需要点击切换到订单
    const activeTabNodes = await DOMUtils.querySelector(
      this.DOM,
      '.farmer-chat__right .common-tab .active-common-item span',
    );

    if (activeTabNodes.length === 0) {
      return ctx;
    }

    const activeTab = await DOMUtils.NodeToElement(this.DOM, activeTabNodes[0]);
    if ((activeTab.textContent || '').trim() !== '订单') {
      // 点击切换到订单
      await this.Runtime.evaluate({
        expression:
          'document.querySelector(".farmer-chat__right .common-tab .common-tab-item:nth-child(1)").click()',
      });
    }

    // 取得商品信息
    // .farmer-chat__right .consulted-goods-container .promotion-header
    const goodsNodes = await DOMUtils.querySelector(
      this.DOM,
      '.farmer-chat__right .consulted-goods-container .promotion-header',
    );

    if (goodsNodes.length !== 0) {
      const goods = await DOMUtils.NodeToElement(this.DOM, goodsNodes[0]);
      ctx.set(CTX_CURRENT_GOODS, (goods.textContent || '').trim());
    }

    // 取得订单信息
    // .farmer-chat__right  .order-tool-content  .vue-recycle-scroller__item-wrapper .order-card
    const orderNodes = await DOMUtils.querySelector(
      this.DOM,
      '.farmer-chat__right .order-tool-content .vue-recycle-scroller__item-wrapper .order-card',
    );

    if (orderNodes.length === 0) {
      return ctx;
    }

    const order = await DOMUtils.NodeToElement(this.DOM, orderNodes[0]);
    // 检查商品信息是否已经存在，如果不存在
    if (!ctx.has(CTX_CURRENT_GOODS)) {
      const goods = order.querySelector('.order-card-closed-row .ellipsis');
      if (goods) {
        ctx.set(CTX_CURRENT_GOODS, (goods.textContent || '').trim());
      }
    }

    // 订单状态 .status-tag span
    const status = order.querySelectorAll('.status-tag span');
    if (status.length > 0) {
      ctx.set(CTX_ORDER_STATUS, (status[0].textContent || '').trim());
    }

    // 订单号 .order-card-title-id span
    const orderId = order.querySelectorAll('.order-card-title-id span');
    if (orderId.length > 0) {
      ctx.set(CTX_ORDER_ID, (orderId[0].textContent || '').trim());
    }

    return ctx;
  }

  private async waitForTimeout(time: number) {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(0);
      }, time);
    });
  }

  private createCtx(): Context {
    const { id, name } = Object.getPrototypeOf(this).constructor.info();
    const ctx = new Map<string, string>();
    ctx.set(CTX_PLATFORM, id);
    ctx.set(CTX_APP_NAME, name);
    ctx.set(CTX_APP_ID, id);
    ctx.set(CTX_INSTANCE_ID, `${this.instance_id}`);
    return ctx;
  }

  private async setupEventListeners() {
    await this.ensureClientConnection();

    if (!this.client) {
      throw new Error('Page API or client is not initialized.');
    }

    const { Runtime, DOM, Page } = this.client;
    await Promise.all([DOM.enable(), Runtime.enable(), Page.enable()]);

    // Listen for navigation and load events
    Page.frameNavigated(async (params) => {
      this.log.debug(`Navigated to ${params.frame.url}`, this.getLogInstance());
      await this.refreshDOM();
    });

    Page.loadEventFired(async () => {
      this.log.debug('Page load event fired', this.getLogInstance());
      await this.refreshDOM();
    });

    // Listen for DOM updates
    DOM.documentUpdated(() => {
      this.log.debug('DOM document updated', this.getLogInstance());
      this.refreshDOM();
    });

    this.Runtime = Runtime;
    this.DOM = DOM;
    this.Page = Page;
  }

  private async ensureClientConnection() {
    try {
      const targets = await CDP.List({
        host: 'localhost',
        port: this.availablePort,
      });

      // 优先寻找 "xxxx-工作台" 的 target
      const target =
        targets.find((t) => t.type === 'page' && t.title.includes('-工作台')) ||
        targets.find((t) => t.type === 'page');

      if (!target) {
        throw new Error('No valid page target found');
      }

      if (this.targetId === target.id && this.client) {
        return false;
      }

      if (this.client) {
        await this.client.close();
      }

      this.client = await CDP({ target });
      this.targetId = target.id;
      this.log.debug('Connected to new target', this.getLogInstance());

      return true;
    } catch (error: any) {
      this.log.error(
        `Failed to connect to target: ${error.message || error}`,
        this.getLogInstance(),
      );
      throw error;
    }
  }

  private async refreshDOM() {
    await this.ensureClientConnection();

    if (!this.DOM || !this.Runtime) {
      throw new Error('DOM or Runtime API is not initialized.');
    }

    try {
      this.log.debug('Refreshing DOM...', this.getLogInstance());

      // Wait for the page to fully load
      const { result } = await this.Runtime.evaluate({
        expression: 'document.readyState',
        returnByValue: true,
      });

      if (result.value !== 'complete') {
        this.log.debug('Page is not fully loaded yet', this.getLogInstance());
        return;
      }

      // Get the new document
      await this.DOM.getDocument({ depth: -1 });

      // Perform any other necessary DOM operations here
      // For example, re-query specific elements or update the page state

      this.log.debug('DOM has been refreshed', this.getLogInstance());
    } catch (error: any) {
      this.log.error(
        `Failed to refresh DOM: ${error.message || error}`,
        this.getLogInstance(),
      );
    }
  }

  private async typeTextIntoElement(selector: string, text: string) {
    try {
      const { Runtime } = this.client;

      // 使用 JavaScript 来设置元素的值
      const result = await Runtime.evaluate({
        expression: `
          (function() {
            const element = document.querySelector('${selector}');
            if (!element) {
              throw new Error('Element not found');
            }
            element.value = '${text.replace(/'/g, "\\'")}';
            element.dispatchEvent(new Event('input', { bubbles: true }));
            element.dispatchEvent(new Event('change', { bubbles: true }));
            return true;
          })()
        `,
        returnByValue: true,
      });

      if (result.exceptionDetails) {
        throw new Error(result.exceptionDetails.text);
      }

      if (!result.result.value) {
        throw new Error('Failed to set element value');
      }

      // 可选：添加一个小延迟
      await new Promise((resolve) => setTimeout(resolve, 100));
    } catch (err) {
      console.error('Error:', err);
    }
  }

  async loadStorageState(): Promise<void> {
    return new Promise((resolve) => {
      resolve();
    });
  }

  async saveStorageState(): Promise<void> {
    return new Promise((resolve) => {
      resolve();
    });
  }

  async deleteStorageState(): Promise<void> {
    return new Promise((resolve) => {
      resolve();
    });
  }

  async getAvailablePort(): Promise<number> {
    return new Promise((resolve, reject) => {
      const server = createServer();
      server.unref();
      server.on('error', reject);
      server.listen(0, () => {
        const { port } = server.address() as { port: number };
        server.close(() => {
          resolve(port);
        });
      });
    });
  }

  getLogInstance(): LogInstance {
    const { id, avatar } = Object.getPrototypeOf(this).constructor.info();
    return {
      id: `${this.instance_id}`,
      app_id: id,
      avatar,
    };
  }
}
