import { JSDOM } from 'jsdom';
import { BrowserContext, Page } from 'playwright';
import { StrategyLifecycle } from '../base';
import { CTX_USERNAME } from '../../backend/constants';
import {
  StrategyInfo,
  LifecycleStateEnum,
  PlatformTypeEnum,
  MessageDTO,
  RoleTypeEnum,
  MsgTypeEnum,
  EnvironmentTypeEnum,
  ILogger,
  IGetReplyFunc,
  IGetDefaultReplyFunc,
} from '../../types';
import { matcheTargetUrl, uploadFile } from '../../utils/playwright';
import G_V from '../globalState';

export class Zhihu extends StrategyLifecycle {
  page: Page;

  instance_id: number;

  log: ILogger;

  status: LifecycleStateEnum;

  context: BrowserContext;

  url = 'https://www.zhihu.com/messages';

  waitUrls = [
    'https://www.zhihu.com/messages*',
    'https://www.zhihu.com/signin*',
  ];

  private initPageCounter: number = 0;

  private maxInitAttempts: number = 3;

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
    this.getDefReply = getDefReply;
  }

  static info(): StrategyInfo {
    return {
      id: 'zhihu',
      type: PlatformTypeEnum.ME_MEDIA,
      name: '知乎',
      avatar: 'https://www.zhihu.com/favicon.ico',
      desc: '知乎知识社区',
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
      this.log.info('等待用户登录知乎中...', this.getLogInstance());
    } else {
      this.initPageCounter += 1;
      await this.page.waitForTimeout(2000); // 等待 2 秒
    }
  }

  async stepRun() {
    await this.checkCurrentUrlAndSwitch();
    await this.handleMessages();
    await this.handleCustomersNotifications();
  }

  async handleCustomersNotifications() {
    const section = this.page.locator('.ChatListGroup-Section:first-child');
    if (!(await section.isVisible())) {
      return;
    }

    this.log.debug(
      `策略 ${Zhihu.info().name} 开始检查消息....`,
      this.getLogInstance(),
    );
    const unreadCount = this.page.locator(
      "[class*='ChatListGroup-SectionTitle']>.Chat-UnreadCount",
    );
    if (!(await unreadCount.count())) {
      return;
    }

    this.log.debug(
      `策略 ${Zhihu.info().name} 获取到新用户 ${unreadCount ? await unreadCount.textContent() : 0} 个....`,
      this.getLogInstance(),
    );

    const notifications = section.locator(
      "[class*='ChatUserListItem'] .Chat-UnreadCount",
    );
    const notificationCount = await notifications.count();
    if (!notificationCount) {
      return;
    }

    for (let i = 0; i < notificationCount; i++) {
      const notification = notifications.nth(i);
      if (!(await notification.isVisible())) {
        continue;
      }

      await notification.first().click();
      await this.handleMessages();
    }
  }

  async handleMessages() {
    this.log.debug(
      `策略 ${Zhihu.info().name} 开始处理消息....`,
      this.getLogInstance(),
    );

    const messagesBox = this.page.locator('.MessagesBox');
    if (!(await messagesBox.count())) {
      return;
    }

    await this.checkLoadingAndWait();
    const username = this.page.locator("[class*='Chat-ChatBox']>header>span");
    if (!(await username.isVisible())) {
      return;
    }

    const usn = await username.textContent();
    if (!usn) {
      return;
    }

    const ctx = this.createCtx();
    ctx.set(CTX_USERNAME, usn);

    const cachedHtml = await messagesBox.innerHTML();
    const dom = new JSDOM(cachedHtml);
    const doc = dom.window.document;

    const messageEles = Array.from(doc.querySelectorAll('.Message-wrapper'));
    if (!messageEles.length) {
      return;
    }

    const lastSevenMessages = messageEles.slice(-G_V.contextCount);
    if (!lastSevenMessages.length) {
      return;
    }

    const mss = messagesBox.locator(
      '.Message-wrapper>.Message>div:nth-child(2) .TextMessage',
    );
    const mssCount = await mss.count();
    if (mssCount === 0) {
      return;
    }

    // 获取最后一个 mss 元素
    const lastMss = mss.nth(mssCount - 1);

    const pMss = lastMss.locator('xpath=..');
    if (!(await pMss.count())) {
      return;
    }

    // 取得最后一个 pMss 的 class
    let classStr = await pMss.getAttribute('class');
    if (!classStr) {
      return;
    }

    classStr = `.${classStr.split(' ')[0]}`;
    let isReceiver = false;

    const trrTxt = await lastMss.getAttribute('class');
    if (!trrTxt) {
      return;
    }

    if (trrTxt.includes('TextMessage-receiver')) {
      isReceiver = true;
    }

    const lastMessage = lastSevenMessages[lastSevenMessages.length - 1];
    const le = await this.checkRole(lastMessage, classStr, isReceiver);
    if (le === RoleTypeEnum.SELF) {
      return;
    }

    const messages: MessageDTO[] = [];
    for (const message of lastSevenMessages) {
      const role = await this.checkRole(message, classStr, isReceiver);
      const { content, type } = await this.extractContent(message);
      messages.push({
        sender: usn,
        role,
        type,
        content,
      });
    }

    if (!messages.length) {
      return;
    }

    let reply = await this.getReply(ctx, messages);
    if (reply.type === MsgTypeEnum.IMAGE) {
      try {
        await uploadFile(this.page, '.UploadPicture-wrapper', reply.content);
        return;
      } catch (e) {
        this.log.error(`发送图片失败：${e}`);
        reply = await this.getDefReply(ctx);
      }
    } else if (reply.type === MsgTypeEnum.NO_REPLY) {
      return;
    }

    const chatInput = this.page.locator('.InputBox-input>.Input');
    if (!(await chatInput.count())) {
      return;
    }

    const sentences = this.splitText(
      reply.content,
      G_V.truncateWordCount,
      G_V.truncateWordKey,
    );

    for (const sentence of sentences) {
      await chatInput.fill(`${sentence}\n`);
      await this.page.waitForTimeout(1000);
      await chatInput.press('Enter');
    }
  }

  private splitText(
    text: string,
    maxLength: number,
    keyword: string,
  ): string[] {
    // 根据最大长度和关键字分割文本
    let segments: string[];
    if (keyword) {
      segments = text
        .split(keyword)
        .map((seg) => seg + keyword)
        .filter((seg) => seg);
    } else {
      segments = Array.from(
        { length: Math.ceil(text.length / maxLength) },
        (_, i) => text.slice(i * maxLength, i * maxLength + maxLength),
      );
    }

    const result: string[] = [];
    let currentSegment = '';

    for (const segment of segments) {
      if (currentSegment.length + segment.length <= maxLength) {
        currentSegment += segment;
      } else {
        result.push(currentSegment);
        currentSegment = segment;
      }
    }

    if (currentSegment) {
      result.push(currentSegment);
    }

    return result;
  }

  async extractContent(message: Element): Promise<{
    content: string;
    type: MsgTypeEnum;
  }> {
    const content = message.querySelector('.TextMessage');
    const img = message.querySelector('.ImageMessage');
    if (img) {
      const srcTxt = img.getAttribute('src');
      if (srcTxt) {
        return {
          content: srcTxt,
          type: MsgTypeEnum.IMAGE,
        };
      }
    }

    if (content) {
      return {
        content: content.textContent || '',
        type: MsgTypeEnum.TEXT,
      };
    }

    return {
      content: '',
      type: MsgTypeEnum.TEXT,
    };
  }

  async checkLoadingAndWait() {
    const loading = this.page.locator('.BounceLoading.MessagesBox-loading');
    if (await loading.isVisible()) {
      this.log.debug('等待加载完成....', this.getLogInstance());
      await this.page.waitForTimeout(1000);
      await this.checkLoadingAndWait();
    }
  }

  async checkRole(
    message: Element,
    classStr: string,
    isReceiver: boolean,
  ): Promise<RoleTypeEnum> {
    // 这里主要图片消息的判断比较特殊，所以得用这种方式
    if (isReceiver) {
      const find = message.querySelector(classStr);
      return find ? RoleTypeEnum.SELF : RoleTypeEnum.OTHER;
    }

    const find = message.querySelector(classStr);
    return find ? RoleTypeEnum.OTHER : RoleTypeEnum.SELF;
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
}
