import { JSDOM } from 'jsdom';
import { BrowserContext, Page, ElementHandle } from 'playwright';
import {
  CTX_USERNAME,
  CTX_ORDER_STATUS,
  CTX_ORDER_ID,
  CTX_CURRENT_GOODS,
  CTX_LOGISTICS_STATUS,
} from '../../backend/constants';
import { StrategyLifecycle } from '../base';
import {
  GenericConfig,
  StrategyInfo,
  LifecycleStateEnum,
  PlatformTypeEnum,
  MessageDTO,
  Context,
  RoleTypeEnum,
  MsgTypeEnum,
  EnvironmentTypeEnum,
  ILogger,
  IGetReplyFunc,
  IGetDefaultReplyFunc,
  IGetGenericConfigFunc,
} from '../../types';
import { matcheTargetUrl, uploadFile } from '../../utils/playwright';
import G_V from '../globalState';

export class Jinritemai extends StrategyLifecycle {
  page: Page;

  instance_id: number;

  log: ILogger;

  status: LifecycleStateEnum;

  context: BrowserContext;

  url: string = 'https://im.jinritemai.com/pc_seller_v2/main/workspace';

  static info(): StrategyInfo {
    return {
      id: 'jinritemai',
      type: PlatformTypeEnum.E_COMMERCE,
      name: '抖店',
      avatar:
        'https://lf3-static.bytednsdoc.com/obj/eden-cn/yvahlyj_upfbvk_zlp/ljhwZthlaukjlkulzlp/pc_creator/favicon_v2_7145ff0.ico',
      desc: '抖店私聊自动回复',
      env: EnvironmentTypeEnum.WEB,
      impl: true,
    };
  }

  private initPageCounter: number = 0;

  private maxInitAttempts: number = 3;

  private waitUrls: string[] = [
    'https://im.jinritemai.com/pc_seller_v2/main/workspace*',
    'https://fxg.jinritemai.com/login*',
    'https://open.douyin.com*',
  ];

  constructor(
    context: BrowserContext,
    instance_id: number,
    log: ILogger,
    private getConfig: IGetGenericConfigFunc,
    private getReply: IGetReplyFunc,
    private getDefReply: IGetDefaultReplyFunc,
  ) {
    super();
    this.context = context;
    this.instance_id = instance_id;
    this.log = log;
    this.getReply = getReply;
    this.getConfig = getConfig;
    this.getDefReply = getDefReply;
  }

  initParams() {
    this.status = LifecycleStateEnum.START;
    this.initPageCounter = 0;
  }

  async init() {
    if (this.initPageCounter >= this.maxInitAttempts) {
      await this.stop();
      return;
    }

    const currentUrl = this.page.url();
    const targetUrl = this.url;
    const foundTargetUrl = currentUrl.includes(targetUrl);

    if (foundTargetUrl) {
      this.initPageCounter = 0;
      this.status = LifecycleStateEnum.RUN;
    } else if (this.waitUrls.some((url) => matcheTargetUrl(url, currentUrl))) {
      this.initPageCounter = 0;
      await this.page.waitForTimeout(1000); // 等待 1 秒
      this.log.info('等待用户登录抖店中...', this.getLogInstance());
    } else {
      this.initPageCounter += 1;
      await this.page.waitForTimeout(2000); // 等待 2 秒
    }
  }

  async stepRun() {
    await this.checkCurrentUrlAndSwitch();
    await this.checkLogin();
    await this.checkGuide();

    // 首先定位到 “当前会话”
    const currentSession = this.page.locator('#rc-tabs-0-tab-current');
    const currentSessionCount = await currentSession.count();
    if (currentSessionCount > 0) {
      // 检查上级是否被选中，没有选中则点击（使用 xpath）
      const parent = currentSession.locator('xpath=..');
      if ((await parent.count()) <= 0) {
        return;
      }

      const clz = await parent.getAttribute('class');
      if (clz && !clz.includes('auxo-tabs-tab-active')) {
        await currentSession.click({ timeout: 2000 });
        await this.page.waitForTimeout(1000);
      }
    }

    await this.handleMessage();
    await this.handleCustomersNotifications();
  }

  async sendReplyInParts(
    chatInput: ElementHandle<Element>,
    replyContent: string,
  ) {
    // Define the maximum length and split key
    const maxLength = G_V.truncateWordCount;
    const splitKey = G_V.truncateWordKey;

    // Split the content based on the split key if it's not empty
    let parts: string[];

    // 根据分隔键拆分内容，如果不为空
    if (splitKey) {
      const regex = new RegExp(
        // eslint-disable-next-line no-useless-escape
        `(${splitKey.replace(/[-\/\\^$.*+?()[\]{}|]/g, '\\$&')})`,
      );
      parts = replyContent.split(regex);
      // 重构列表以确保分隔键包含在部分中
      parts = parts.reduce<string[]>((acc, part, index) => {
        if (index % 2 === 0) {
          acc.push(part + (parts[index + 1] || ''));
        }
        return acc;
      }, []);
    } else {
      parts = [];
      for (let i = 0; i < replyContent.length; i += maxLength) {
        parts.push(replyContent.slice(i, i + maxLength));
      }
    }

    for (const part of parts) {
      const sanitizedPart = part.replace(/\n/g, '');
      // await chatInput.sendKeys(sanitizedPart);
      await chatInput.fill(sanitizedPart);
      await new Promise((resolve) => setTimeout(resolve, 1000)); // 延迟 1 秒
      await this.page.keyboard.press('Enter');
    }
  }

  async handleMessage() {
    this.log.debug(
      `策略 ${Jinritemai.info().name} 开始处理消息....`,
      this.getLogInstance(),
    );

    const messageBox = this.page.locator('.messageList');
    if ((await messageBox.count()) === 0) {
      return;
    }

    const usn = await this.getSession();
    if (!usn) {
      return;
    }

    const cachedHtml = await messageBox.innerHTML();
    const dom = new JSDOM(cachedHtml);
    const doc = dom.window.document;

    const messageEles = Array.from(
      doc.querySelectorAll("[data-qa-id='qa-message-warpper']"),
    );
    if (!messageEles) {
      return;
    }

    const lastSomeMessages = await this.filterMessages(
      messageEles,
      G_V.contextCount,
    );

    if (lastSomeMessages.length === 0) {
      return;
    }

    // let tmpCtx = this.createCtx();
    // tmpCtx.set(CTX_USERNAME, usn);

    // // 尝试提取订单信息
    // tmpCtx = await this.extractOrderInfo(tmpCtx);

    // // debug
    // for (const message of lastSomeMessages) {
    //   const role = this.checkRole(message);
    //   const { content } = this.extractContent(message);
    //   console.log(`role: ${role}, content: ${content}`);
    // }

    // console.log('tmpCtx:', tmpCtx);
    const cfg = await this.getConfig(Jinritemai.info().id, this.instance_id);

    const lastMessage = lastSomeMessages[lastSomeMessages.length - 1];
    const rl = this.checkRole(lastMessage);
    const { content: cl } = this.extractContent(lastMessage);
    if (
      rl === RoleTypeEnum.SELF &&
      cfg.jinritemaiDefaultReplyMatch.trim() !== cl.trim()
    ) {
      return;
    }

    let ctx = this.createCtx();
    ctx.set(CTX_USERNAME, usn);

    // 尝试提取订单信息
    ctx = await this.extractOrderInfo(ctx);

    const messages: MessageDTO[] = [];
    for (const message of lastSomeMessages) {
      const role = this.checkRole(message);
      const { content, type } = this.extractContent(message);

      messages.push({
        sender: usn,
        role,
        content,
        type,
      });
    }

    let reply = await this.getReply(ctx, messages);
    if (reply.type === MsgTypeEnum.IMAGE) {
      const uploadBtn = this.page.locator("span[data-qa-id='qa-send-img']");
      if ((await uploadBtn.count()) > 0) {
        try {
          await uploadFile(this.page, "input[type='file']", reply.content);
          await this.page.waitForTimeout(2000);
          const submitBtn = this.page.locator(
            "div[data-qa-id='qa-send-img-popup-submit']",
          );

          if ((await submitBtn.count()) === 0) {
            throw new Error('未找到发送图片按钮');
          }

          await submitBtn.first().click();
          return;
        } catch (e) {
          this.log.error(`发送图片失败：${e}`, this.getLogInstance());
          reply = await this.getDefReply(ctx);
        }
      }
    } else if (reply.type === MsgTypeEnum.NO_REPLY) {
      return;
    } else if (reply.type === MsgTypeEnum.TRANSFER) {
      this.log.info(
        `策略 ${Jinritemai.info().name} 开始转接会话....`,
        this.getLogInstance(),
      );

      const replyContent = reply.content || cfg.defaultTransferReply;
      if (cfg.hasTransferReply && replyContent.trim()) {
        await this.sendReply(replyContent);
      }

      await this.transferChat(cfg);
      return;
    }

    await this.sendReply(reply.content);
  }

  async handleCustomersNotifications() {
    this.log.debug(
      `策略 ${Jinritemai.info().name} 开始检查新的客户通知....`,
      this.getLogInstance(),
    );

    const notifications = this.page.locator(
      "[data-kora='conversation'] sup[class*='auxo-scroll-number auxo-badge-count auxo-badge-count-sm']",
    );

    const notificationCount = await notifications.count();
    if (notificationCount === 0) {
      return;
    }

    this.log.debug(
      `策略 ${Jinritemai.info().name} 获取到新用户 ${notificationCount} 个....`,
      this.getLogInstance(),
    );

    for (let i = 0; i < notificationCount; i++) {
      const notification = notifications.nth(i);
      const parent = notification.locator('xpath=../../..');

      if ((await parent.count()) === 0) {
        continue;
      }

      const isDisplayed = await parent.isVisible();
      if (!isDisplayed) {
        continue;
      }

      await parent.click({ timeout: 2000 });
      await this.page.waitForTimeout(1000);
    }
  }

  async sendReply(reply: string) {
    const chatInput = await this.page.$(
      '[data-qa-id="qa-send-message-textarea"]',
    );
    if (!chatInput) {
      this.log.error('未找到输入框', this.getLogInstance());
      return;
    }

    await this.sendReplyInParts(chatInput, reply);

    // 抖店偶发发送失败（红色感叹号），检测到失败图标时自动重试，最多 2 次
    for (let attempt = 0; attempt < 2; attempt += 1) {
      await this.page.waitForTimeout(1200);
      const failed = this.page.locator('.i-icon-new-send-faild');
      if ((await failed.count()) === 0) {
        break;
      }
      this.log.warn(
        `消息发送失败，自动重试第 ${attempt + 1} 次`,
        this.getLogInstance(),
      );
      await failed.last().click().catch(() => undefined);
    }
  }

  async checkCurrentUrlAndSwitch() {
    const currentUrl = this.page.url();
    const targetUrl = this.url;

    if (this.waitUrls.some((url) => matcheTargetUrl(url, currentUrl))) {
      if (!currentUrl.includes(targetUrl)) {
        this.status = LifecycleStateEnum.INIT;
      }
    } else {
      this.status = LifecycleStateEnum.START;
      await this.stop();
    }
  }

  async checkGuide() {
    const modalWindow = this.page.locator(
      "div.auxo-modal-wrap  [class*='close_']",
    );
    if ((await modalWindow.count()) > 0) {
      await modalWindow.first().click();
      await this.page.waitForTimeout(1000);
    }

    const guideExitBtn = this.page.locator('.ecom-guide-normal-actions-extra');
    if (await guideExitBtn.isVisible()) {
      await guideExitBtn.first().click();
      await this.page.waitForTimeout(1000);
    }
  }

  async checkLogin() {
    const loginError = this.page.locator(
      '.auxo-message-custom-content.auxo-message-error > span:not([role="img"])',
    );

    if ((await loginError.count()) > 0) {
      // 再检查内容是否是 "登录过期，请重新登录"
      const txt = await loginError.textContent();
      if (txt && txt.includes('登录过期，请重新登录')) {
        await this.page.goto('https://fxg.jinritemai.com/login');
        await this.page.waitForTimeout(2000);
      }
    }
  }

  async getSession(): Promise<string> {
    const username = this.page.locator(
      "div[data-qa-id='qa-user-portrait-username']",
    );

    // 取得商品信息
    const goods = this.page.locator(
      "div[class='auxo-tabs-content-holder'] [id*='panel-combination'] > div > div > div > div",
    );

    const getDefaultSession = async (): Promise<string> => {
      if ((await username.count()) > 0) {
        const val = (await username.textContent()) || '';
        if (val.trim()) {
          return val.trim();
        }
      }

      // 抖店新版移除了 data-qa-id='qa-user-portrait-username'，用会话头部昵称兜底
      try {
        const fallback = await this.page.evaluate(() => {
          const nodes = Array.from(document.querySelectorAll('div'));
          const hit = nodes.find((el) => {
            const text = (el as HTMLElement).innerText || '';
            return text.includes('添加备注') && text.trim().length < 30;
          });
          if (!hit) return '';
          return ((hit as HTMLElement).innerText || '').split('\n')[0].trim();
        });
        return fallback || '';
      } catch {
        return '';
      }
    };

    if ((await goods.count()) > 0) {
      // 选择第一个商品，并确保我们只获取到一个商品
      const firstGoods = goods.first();

      // 使用更具体的选择器来定位商品头像元素
      const goodsAvatarEle = firstGoods.locator(
        'div[class*="less"]:first-child',
      );

      // 确保我们只处理单个元素
      if ((await goodsAvatarEle.count()) !== 1) {
        const val = await getDefaultSession();
        return val;
      }

      // 尝试获取style属性，如果失败则返回默认session
      try {
        const style = await goodsAvatarEle.getAttribute('style');
        if (!style) {
          const val = await getDefaultSession();
          return val;
        }
      } catch (error) {
        console.error('获取style属性失败:', error);
        const val = await getDefaultSession();
        return val;
      }

      const goodsNameEle = firstGoods.locator(
        'div:nth-child(2) > div:first-child',
      );
      const goodsName =
        (await goodsNameEle.count()) > 0
          ? (await goodsNameEle.textContent()) || '未找到商品'
          : '未找到商品';

      return goodsName;
    }

    const val = await getDefaultSession();
    return val;
  }

  private async filterMessages(messages: Element[], num: number) {
    // 创建一个副本以避免修改原数组
    const reversedMessages = [...messages].reverse();

    const someMessages: Element[] = [];
    let count = 0;

    for (const message of reversedMessages) {
      const chat = message.querySelector(
        "div[style*='position: relative; display:']",
      );

      if (!chat) {
        continue;
      }

      if (count >= num) {
        break;
      }

      count += 1;
      someMessages.push(chat);
    }

    // 还原顺序
    return someMessages.reverse();
  }

  private checkRole(chat: Element) {
    const styleTxt = chat.getAttribute('style');
    if (!styleTxt) {
      return RoleTypeEnum.SELF;
    }

    if (styleTxt.indexOf('row-reverse') <= 0) {
      return RoleTypeEnum.OTHER;
    }

    return RoleTypeEnum.SELF;
  }

  private extractContent(chat: Element): {
    content: string;
    type: MsgTypeEnum;
  } {
    try {
      const box = chat.querySelector("[class*='auxo-dropdown-trigger']");

      if (!box) {
        return this.getDefaultContent(chat);
      }

      if (box.tagName.toLowerCase() === 'img') {
        return this.extractImageContent(box);
      }

      return this.extractCardContent(box);
    } catch (error) {
      console.error('Error extracting content:', error);
      return this.getDefaultContent(chat);
    }
  }

  private getDefaultContent(chat: Element): {
    content: string;
    type: MsgTypeEnum;
  } {
    const content = chat.querySelector('pre>span');
    return {
      content: content?.textContent || '',
      type: MsgTypeEnum.TEXT,
    };
  }

  private extractImageContent(box: Element): {
    content: string;
    type: MsgTypeEnum;
  } {
    const contentVal = box.getAttribute('src');
    return contentVal
      ? { content: contentVal, type: MsgTypeEnum.IMAGE }
      : this.getDefaultContent(box.closest('chat') || document.body);
  }

  private extractCardContent(box: Element): {
    content: string;
    type: MsgTypeEnum;
  } {
    let contentVal = '""""';

    const orderCard = box.querySelector(
      "[data-qa-id='qa-ordercard-view-order-number']",
    );
    const goodsName = box.querySelector(
      "[class='chatd-card-main'] div:nth-child(2) [class='pigeon-card-place-holder-text']:nth-child(1) div span",
    );

    if (orderCard) {
      contentVal += `订单号：${orderCard.textContent || ''}\n`;
      const goodsNameCard = box.querySelector(
        'div:nth-child(2)>div>div:nth-child(1)',
      );
      if (goodsNameCard) {
        contentVal += `商品名称：${goodsNameCard.textContent || ''}\n`;
      }
    } else if (goodsName) {
      contentVal += `商品名称：${goodsName.textContent || ''}\n`;
    } else {
      return this.getDefaultContent(box.closest('chat') || document.body);
    }

    contentVal += '""""';
    return { content: contentVal, type: MsgTypeEnum.TEXT };
  }

  private async extractOrderInfo(ctx: Context) {
    const orderInfoO = await this.page.$(
      "[class*='ecom-collapse-item ecom-collapse-item-active']",
    );

    if (!orderInfoO) {
      return ctx;
    }

    const dom = new JSDOM(await orderInfoO.innerHTML());
    const orderInfo = dom.window.document;

    const goodsName = orderInfo.querySelector(
      '.ecom-dorami-info-card-content-horizontal .textSpecial span',
    );
    if (goodsName) {
      ctx.set(CTX_CURRENT_GOODS, goodsName.textContent || '');
    }

    const orderId = orderInfo.querySelector(
      '.ecom-collapse-header > div:nth-of-type(2) > div:nth-of-type(1)  > div:nth-of-type(2)',
    );
    if (orderId) {
      ctx.set(CTX_ORDER_ID, orderId.textContent || '');
    }

    // 订单状态：
    // [待支付]、[备货中]、[已发货]、[售后中]、[已完成]、[已关闭]、[24h内需发货]、[超时未发货]
    // 备货中是指已支付未发货的订单
    // 已关闭是指退款和未成功支付的订单
    const orderStatus = orderInfo.querySelector(
      '.ecom-collapse-header > div:nth-of-type(2) > div:first-child .sp-tag-content',
    );
    if (orderStatus) {
      ctx.set(CTX_ORDER_STATUS, orderStatus.textContent || '');
    }

    // 物流状态  [共1件]  [已发1/1] 这样的格式
    const logisticsStatus = orderInfo.querySelector(
      '.ecom-dorami-info-card-content-horizontal .textSpecial + * span span',
    );
    if (logisticsStatus) {
      ctx.set(CTX_LOGISTICS_STATUS, logisticsStatus.textContent || '');
    }

    return ctx;
  }

  private async transferChat(cfg: GenericConfig) {
    const transferChatBtn = this.page.locator(
      "[data-qa-id='qa-transfer-conversation']",
    );
    if (!(await transferChatBtn.count())) {
      return;
    }

    await transferChatBtn.first().click();
    await this.page.waitForTimeout(1000);

    const transferChatBox = this.page.locator(
      "#workspace-chat [class*='auxo-tabs auxo-tabs-top auxo-tabs-bottom-line']",
    );
    if (!(await transferChatBox.count())) {
      return;
    }

    const transferChatInput = transferChatBox.locator(
      'input[placeholder="请输入在线客服昵称"]',
    );
    if (!(await transferChatInput.count())) {
      return;
    }

    const match = cfg.transferReplyMatch.trim();
    if (match) {
      await transferChatInput.first().fill(match);
      await this.page.waitForTimeout(1500);
    }

    const tabs = transferChatBox.locator('.auxo-tabs-tab');
    if (!(await tabs.count())) {
      return;
    }

    // 子按钮 class="auxo-tabs-tab-btn" 检查 auxo-tabs-tab-active 的是否是 "转接到客服"
    for (let i = 0; i < (await tabs.count()); i++) {
      const tab = tabs.nth(i);
      const clz = await tab.getAttribute('class');
      if (!clz) {
        continue;
      }

      if (clz.includes('auxo-tabs-tab-active')) {
        const btn = tab.locator('.auxo-tabs-tab-btn');
        if (!(await btn.count())) {
          continue;
        }

        if ((await btn.textContent())?.trim() === '转接到客服') {
          break;
        }

        await tab.first().click();
      }
    }

    await this.page.waitForTimeout(1000);

    // 修改这里，使用 first() 方法选择第一个匹配的元素
    const btn = this.page
      .locator("[data-qa-id='qa-transfer-customer']")
      .first();

    // 检查元素是否存在并且可见
    if (await btn.isVisible()) {
      try {
        await btn.first().click();
        console.log('成功点击转接按钮');
      } catch (error) {
        console.error('点击转接按钮时发生错误:', error);
      }
    } else {
      console.log('转接按钮不可见或不存在');
    }
  }
}
