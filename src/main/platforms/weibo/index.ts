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

export class Weibo extends StrategyLifecycle {
  page: Page;

  instance_id: number;

  log: ILogger;

  status: LifecycleStateEnum;

  context: BrowserContext;

  url: string = 'https://api.weibo.com/chat#/chat';

  waitUrls: string[] = [
    'https://api.weibo.com/chat#/chat/*',
    'https://api.weibo.com/chat#/*',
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
      id: 'weibo',
      type: PlatformTypeEnum.HOT,
      name: '微博私信',
      avatar: 'https://conchfairy.sinajs.cn/chat/favicon.ico',
      desc: '微博私信自动回复',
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
      this.log.info('等待用户登录微博中...', this.getLogInstance());
    } else {
      this.initPageCounter += 1;
      await this.page.waitForTimeout(2000); // 等待 2 秒
    }
  }

  async stepRun() {
    await this.checkCurrentUrlAndSwitch();
    await this.handleCustomersNotifications();
    await this.handleMessage();
  }

  async handleCustomersNotifications() {
    const users = this.page.locator('[class*="num fff font"]');
    const userCount = await users.count();
    if (!userCount) {
      return;
    }

    this.log.debug(
      `策略 ${Weibo.info().name} 获取到新用户 ${userCount} 个....`,
      this.getLogInstance(),
    );

    for (let i = 0; i < userCount; i++) {
      const user = users.nth(i);
      if (!(await user.isVisible())) {
        continue;
      }

      await user.first().click();
      await this.handleMessage();
    }
  }

  async handleMessage() {
    this.log.debug(
      `策略 ${Weibo.info().name} 开始处理消息....`,
      this.getLogInstance(),
    );

    const messageBox = this.page.locator('.message-wrapper .chat-content');
    if (!(await messageBox.isVisible())) return;

    const usernameElement = this.page.locator(
      "div[class*='friendname one-line hvhd']>div>span",
    );
    if (!(await usernameElement.isVisible())) return;

    const usn = await usernameElement.textContent();
    const ctx = this.createCtx();
    ctx.set(CTX_USERNAME, usn || '');

    const cachedHtml = await messageBox.innerHTML();
    const dom = new JSDOM(cachedHtml);
    const doc = dom.window.document;
    const messageEles = Array.from(doc.querySelectorAll('li'));
    if (!messageEles.length) {
      return;
    }

    const lastMessage = messageEles[messageEles.length - 1];
    const rl = await this.checkRole(lastMessage);
    if (rl === RoleTypeEnum.SELF) {
      return;
    }

    const chatInput = this.page.locator("[id='webchat-textarea']");

    if (!(await chatInput.isVisible())) {
      return;
    }

    const lastSevenMessages = messageEles.slice(-Number(G_V.contextCount));

    const messages: MessageDTO[] = [];
    for (const message of lastSevenMessages) {
      const role = await this.checkRole(message);
      const { content, type } = await this.extractContent(message);
      messages.push({
        sender: usn || '',
        role,
        type,
        content,
      });
    }

    let reply = await this.getReply(ctx, messages);
    if (reply.type === MsgTypeEnum.IMAGE) {
      try {
        const uploadBtn = this.page.locator("i[class='icon icon-msg tp']");
        if (!(await uploadBtn.isVisible())) {
          throw new Error('找不到上传按钮');
        }

        await uploadFile(this.page, "input[type='file']", reply.content);
        return;
      } catch (e) {
        this.log.error(`发送图片失败：${e}`, this.getLogInstance());
        reply = await this.getDefReply(ctx);
      }
    } else if (reply.type === MsgTypeEnum.NO_REPLY) {
      return;
    }

    const sentences = this._split_text(
      reply.content,
      G_V.truncateWordCount,
      G_V.truncateWordKey,
    );
    for (const sentence of sentences) {
      await chatInput.fill(sentence);
      await this.page.keyboard.press('Enter');
      await this.page.waitForTimeout(1000);
    }
  }

  private _split_text(
    text: string,
    max_length: number,
    keyword: string | undefined,
  ): string[] {
    const segments = keyword
      ? text
          .split(keyword)
          .map((seg) => seg + keyword)
          .filter((seg) => seg)
      : Array.from({ length: Math.ceil(text.length / max_length) }, (_, i) =>
          text.slice(i * max_length, (i + 1) * max_length),
        );

    const result: string[] = [];
    let current_segment = '';
    for (const segment of segments) {
      if (current_segment.length + segment.length <= max_length) {
        current_segment += segment;
      } else {
        result.push(current_segment);
        current_segment = segment;
      }
    }

    if (current_segment) {
      result.push(current_segment);
    }

    return result;
  }

  async checkRole(message: Element): Promise<RoleTypeEnum> {
    const chat = message.querySelector('div[class*="bubble_cont basi"]');
    if (!chat) {
      return RoleTypeEnum.SELF;
    }

    const classTxt = chat.getAttribute('class');
    if (!classTxt) {
      return RoleTypeEnum.SELF;
    }

    return classTxt.includes('left') ? RoleTypeEnum.OTHER : RoleTypeEnum.SELF;
  }

  async extractContent(message: Element): Promise<{
    content: string;
    type: MsgTypeEnum;
  }> {
    const img = message.querySelector('div[class*="card"]>div>img');
    if (img) {
      return {
        content: img.getAttribute('src') || '',
        type: MsgTypeEnum.IMAGE,
      };
    }

    const video = message.querySelector('div[class*="card"]>div>video');
    if (video) {
      return {
        content: video.getAttribute('src') || '',
        type: MsgTypeEnum.VIDEO,
      };
    }

    const text = message.querySelector('div>p[class*="puretext"]');
    if (text) {
      return {
        content: text.textContent || '',
        type: MsgTypeEnum.TEXT,
      };
    }

    return {
      content: message.textContent || '',
      type: MsgTypeEnum.TEXT,
    };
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

// 消息数 [class*='num fff font']
// 取得消息  .message-item
// 用户名 div[class*='friendname one-line hvhd']>div>span

// 取的全部消息的内容  div[class*='bubble_cont basi']>div>a,div[class*='bubble_cont basi']>div>p[class*='puretext'],[class*='bubble_cont basi']>div>div>div[class*='content'],div[class*='bubble_cont basi']>div[class*='card']>div>img,div[class*='bubble_cont basi']>div[class*='card']>div>video
// 气泡内容 div[class*='bubble_cont basi']
// 用户的消息 bubble_cont basi left
// 我的消息 bubble_cont basi right
// 输入框  [id='webchat-textarea']
