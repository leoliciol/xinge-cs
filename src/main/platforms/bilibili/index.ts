import { JSDOM } from 'jsdom';
import { ElementHandle, BrowserContext, Page } from 'playwright';
import { StrategyLifecycle } from '../base';
import { matcheTargetUrl, uploadFile } from '../../utils/playwright';
import {
  ILogger,
  StrategyInfo,
  PlatformTypeEnum,
  LifecycleStateEnum,
  MessageDTO,
  IGetReplyFunc,
  IGetDefaultReplyFunc,
  RoleTypeEnum,
  MsgTypeEnum,
  EnvironmentTypeEnum,
} from '../../types';
import { CTX_USERNAME } from '../../backend/constants';
import G_V from '../globalState';

export class Bilibili extends StrategyLifecycle {
  status: LifecycleStateEnum = LifecycleStateEnum.START;

  context: BrowserContext;

  page: Page;

  instance_id: number;

  log: ILogger;

  url: string = 'https://message.bilibili.com/#/whisper';

  private initPageCounter: number = 0;

  private maxInitAttempts: number = 3;

  private waitUrls: string[] = [
    'https://message.bilibili.com/#/whisper*',
    'https://passport.bilibili.com/login*',
    'https://open.weixin.qq.com/connect/qrconnect*', // 微信登录
  ];

  constructor(
    context: BrowserContext,
    instance_id: number,
    log: ILogger,
    private getReply: IGetReplyFunc,
    private getDefReply: IGetDefaultReplyFunc,
  ) {
    super();
    this.context = context;
    this.instance_id = instance_id;
    this.log = log;
    this.getReply = getReply;
  }

  static info(): StrategyInfo {
    return {
      id: 'bilibili',
      type: PlatformTypeEnum.HOT,
      name: 'bilibili',
      avatar: 'https://bilibili.com/favicon.ico',
      desc: 'bilibili 私聊自动回复',
      env: EnvironmentTypeEnum.WEB,
      impl: true,
    };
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
      this.log.info('等待用户登录 bilibili 中...', this.getLogInstance());
    } else {
      this.initPageCounter += 1;
      await this.page.waitForTimeout(2000); // 等待 2 秒
    }
  }

  async stepRun() {
    await this.checkCurrentUrlAndSwitch();
    await this.handleCustomersNotifications();
    await this.handleUnFollowedMessages();
    await this.handleMessages();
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

  async handleCustomersNotifications() {
    const listContainer = this.page.locator("div[class*='list-container']");
    if (!(await listContainer.count())) return;

    const listItems = listContainer.locator("div[class='list-item']");
    const count = await listItems.count();
    if (count === 0) return;

    // 只取得前 5 个对话
    const itemsToProcessCount = Math.min(count, 5); // 最多处理前 5 个对话

    for (let i = 0; i < itemsToProcessCount; i++) {
      const notify = listItems.nth(i).locator('.notify.notify-number');
      if (await notify.count()) {
        await notify.first().click();
        await this.page.waitForTimeout(1000);
        await this.handleMessages();
      }
    }
  }

  async handleUnFollowedMessages() {
    const unFollowedMessagesBtn = this.page.locator(
      ".name-box > div[title='未关注人消息']",
    );
    if (!(await unFollowedMessagesBtn.count())) return;

    await unFollowedMessagesBtn.first().click();
    await this.page.waitForTimeout(1000);

    const listContainer = this.page.locator("div[class*='list-container']");
    if (!(await listContainer.count())) return;

    const listItems = listContainer.locator("div[class='list-item']");
    const count = await listItems.count();
    if (count === 0) return;

    // 只取得前 5 个对话
    const itemsToProcessCount = Math.min(count, 5); // 最多处理前 5 个对话

    for (let i = 0; i < itemsToProcessCount; i++) {
      await listItems.nth(i).first().click();
      await this.page.waitForTimeout(1000);
      await this.handleMessages();
    }

    const myMessagesBtn = this.page.locator("[title='我的消息']");
    if (await myMessagesBtn.count()) {
      await myMessagesBtn.first().click();
      await this.page.waitForTimeout(1000);
    }
  }

  async handleMessages() {
    const messageBox = this.page.locator("[class='message-list']");
    if (!(await messageBox.count())) return;

    if (!(await messageBox.isVisible())) return;

    const dialog = this.page.locator("[class='dialog']");
    if (!(await dialog.count())) return;

    const usernameElement = dialog.locator("div[class='title'] > span");
    if (!(await usernameElement.count())) return;

    const usn = await usernameElement.innerText();
    const ctx = this.createCtx();
    ctx.set(CTX_USERNAME, usn);

    const cachedHtml = await messageBox.innerHTML();
    const dom = new JSDOM(cachedHtml);
    const doc = dom.window.document;
    const messageEles = Array.from(doc.querySelectorAll('.msg-item'));
    if (!messageEles) return;

    const lastSomeMessages = messageEles.slice(-G_V.contextCount);
    const lastMessage = lastSomeMessages[lastSomeMessages.length - 1];
    const classTxt = lastMessage.getAttribute('class');

    if (!classTxt) return;

    const rol = classTxt.includes('not-me')
      ? RoleTypeEnum.OTHER
      : RoleTypeEnum.SELF;
    if (rol === RoleTypeEnum.SELF) return;

    const messages: MessageDTO[] = [];
    for (const message of lastSomeMessages) {
      const content = message.querySelector('.message-content');
      if (!content) continue;

      const clzTxt = content.getAttribute('class');
      if (!clzTxt) continue;

      const role = clzTxt.includes('is-me')
        ? RoleTypeEnum.SELF
        : RoleTypeEnum.OTHER;
      const img = content.querySelector('img');
      const type = img ? MsgTypeEnum.IMAGE : MsgTypeEnum.TEXT;
      const val = img ? img.getAttribute('src') : content.textContent;

      messages.push({
        sender: usn,
        content: val || '',
        role,
        type,
      });
    }

    if (messages.length === 0) return;

    let reply = await this.getReply(ctx, messages);
    if (reply.type === MsgTypeEnum.IMAGE) {
      try {
        await uploadFile(this.page, '.image-upload-btn', reply.content);
        return;
      } catch (e) {
        this.log.error(`发送图片失败：${e}`);
        reply = await this.getDefReply(ctx);
      }
    } else if (reply.type === MsgTypeEnum.NO_REPLY) {
      return;
    }

    const chatInput = dialog.locator('#editor');
    if (!(await chatInput.count())) return;

    const ele = await chatInput.elementHandle();
    if (!ele) return;

    const dialogEle = await dialog.elementHandle();
    if (!dialogEle) return;

    await this.sendReplyInParts(ele, reply.content, dialogEle);
  }

  async sendReplyInParts(
    chatInput: ElementHandle<Element>,
    replyContent: string,
    dialog: ElementHandle<Element>,
  ) {
    if (chatInput) {
      const maxLength = G_V.truncateWordCount;
      const splitKey = G_V.truncateWordKey;

      let parts: string[];
      if (splitKey) {
        parts = replyContent.split(new RegExp(`(${splitKey})`));
      } else {
        parts = replyContent.match(new RegExp(`.{1,${maxLength}}`, 'g')) || [];
      }

      for (const part of parts) {
        const sanitizedPart = part.replace(/\n/g, '');
        await chatInput.fill(sanitizedPart);
        await this.page.waitForTimeout(1000);
        const btn = await dialog.$("[class*='btn-box send-btn']");
        if (btn) {
          await btn.click();
          await this.page.waitForTimeout(1000);
        } else {
          this.log.warn('找不到发送按钮');
          await chatInput.press('Enter');
        }
      }
    }
  }
}
