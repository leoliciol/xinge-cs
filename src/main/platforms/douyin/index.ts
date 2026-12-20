import { JSDOM } from 'jsdom';
import { BrowserContext, Page, Locator } from 'playwright';
import {
  LifecycleStateEnum,
  PlatformTypeEnum,
  EnvironmentTypeEnum,
  RoleTypeEnum,
  MsgTypeEnum,
  StrategyInfo,
  ILogger,
  IGetReplyFunc,
  IGetDefaultReplyFunc,
} from '../../types';
import { StrategyLifecycle } from '../base';
import { CTX_USERNAME } from '../../backend/constants';
import { matcheTargetUrl } from '../../utils/playwright';
import G_V from '../globalState';

export class Douyin extends StrategyLifecycle {
  status: LifecycleStateEnum = LifecycleStateEnum.START;

  context: BrowserContext;

  page: Page;

  instance_id: number;

  log: ILogger;

  url: string = 'https://creator.douyin.com/creator-micro/data/following/chat';

  private waitUrls: string[] = [
    'https://creator.douyin.com/creator-micro/data/following/chat*',
    'https://creator.douyin.com',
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
      id: 'douyin',
      type: PlatformTypeEnum.ME_MEDIA,
      name: '抖音',
      avatar:
        'https://lf3-static.bytednsdoc.com/obj/eden-cn/yvahlyj_upfbvk_zlp/ljhwZthlaukjlkulzlp/pc_creator/favicon_v2_7145ff0.ico',
      desc: '抖音私聊自动回复',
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
      this.log.info('等待用户登录抖音中...', this.getLogInstance());
    } else {
      this.initPageCounter += 1;
      await this.page.waitForTimeout(2000); // 等待 2 秒
    }
  }

  async stepRun() {
    await this.checkCurrentUrlAndSwitch();
    await this.checkHelpButton();
    const tab = this.page.locator('div.semi-tabs-tab.semi-tabs-tab-active');
    if ((await tab.isVisible()) && !(await tab.getAttribute('disabled'))) {
      try {
        await tab.first().click();
      } catch (e) {
        this.log.warn(`点击 Tab 时发生异常：${e}`, this.getLogInstance());
      }
    }

    await this.handleMessage();
    await this.handleCustomersNotifications();
  }

  async handleCustomersNotifications() {
    this.log.debug(
      `策略 ${Douyin.info().name} 开始检查新的客户通知....`,
      this.getLogInstance(),
    );

    const users = this.page.locator(
      '.semi-badge-primary.semi-badge-solid.semi-badge-rightTop.semi-badge-count',
    );

    const userCount = await users.count();
    this.log.debug(
      `策略 ${Douyin.info().name} 获取到新用户 ${userCount} 个....`,
      this.getLogInstance(),
    );

    if (userCount === 0) return;

    for (let i = 0; i < userCount; i++) {
      const user = users.nth(i);
      if (!(await user.isVisible())) continue;

      const userParent = await user.evaluateHandle((el) => el.parentElement);
      if (!userParent) continue;

      await user.first().click();
      await this.handleMessage();
    }
  }

  async sendReplyInParts(chat_input: Locator, reply_content: string) {
    if (chat_input) {
      const max_length = G_V.truncateWordCount;
      const split_key = G_V.truncateWordKey;

      let parts: string[];
      if (split_key) {
        parts = reply_content
          .split(new RegExp(`(${split_key})`))
          .map((part) => part.trim());
      } else {
        parts =
          reply_content.match(new RegExp(`.{1,${max_length}}`, 'g')) || [];
      }

      for (const part of parts) {
        const sanitizedPart = part.replace(/\n/g, '');
        await chat_input.fill(sanitizedPart);
        await this.page.keyboard.press('Enter');
        await this.page.waitForTimeout(1000);
      }
    }
  }

  async handleMessage() {
    this.log.debug(
      `策略 ${Douyin.info().name} 开始处理消息....`,
      this.getLogInstance(),
    );

    const messageBox = this.page.locator("div[class*='box-container']");
    if (!(await messageBox.count())) return;

    const cachedHtml = await messageBox.innerHTML();
    const dom = new JSDOM(cachedHtml);
    const doc = dom.window.document;

    const usernameElement = this.page.locator(
      "strong[class*='box-header-name']",
    );
    if (!(await usernameElement.count())) return;

    const username = await usernameElement.innerText();
    const messages = Array.from(
      doc.querySelectorAll("div[class*='box-item--TSTUb']"),
    );
    if (!messages.length) return;

    const lastSomeMessages = messages
      .slice(-40)
      .map((message) => {
        const role = this.checkRole(message);
        const { content, type } = this.extractContent(message);
        return {
          sender: username,
          role,
          content,
          type,
        };
      })
      .slice(-Number(G_V.contextCount));

    // 取得最后一个类型是非 SYSTEM 的消息
    const lastMessage = lastSomeMessages
      .slice()
      .reverse()
      .find((msg) => msg.role !== RoleTypeEnum.SYSTEM);

    if (!lastMessage || lastMessage.role === RoleTypeEnum.SELF) return;

    const ctx = this.createCtx();
    ctx.set(CTX_USERNAME, username);

    let reply = await this.getReply(ctx, lastSomeMessages);

    if (reply.type === MsgTypeEnum.IMAGE) {
      this.log.warn(
        `${Douyin.info().name} 暂不支持发送图片消息`,
        this.getLogInstance(),
      );
      reply = await this.getDefReply(ctx);
    } else if (reply.type === MsgTypeEnum.NO_REPLY) {
      return;
    }

    const chatInput = this.page.locator("div[class*='chat-input']");
    if (!(await chatInput.count())) return;

    await this.sendReplyInParts(chatInput, reply.content);
  }

  extractContent(message: Element): {
    content: string;
    type: MsgTypeEnum;
  } {
    const img = message.querySelector("div[class*='box-item-message']>div>img");
    if (img) {
      return {
        content: img.getAttribute('src') || '',
        type: MsgTypeEnum.IMAGE,
      };
    }

    const text_v = message.querySelector("div[class*='box-item-message']>pre");
    if (text_v) {
      return {
        content: text_v.textContent || '',
        type: MsgTypeEnum.TEXT,
      };
    }

    return {
      content: message.textContent || '',
      type: MsgTypeEnum.TEXT,
    };
  }

  checkRole(message: Element): RoleTypeEnum {
    const classTxt = message.getAttribute('class');
    if (!classTxt) return RoleTypeEnum.SELF;

    if (classTxt.includes('is-me')) {
      return RoleTypeEnum.SELF;
    }
    if (classTxt.includes('tip--')) {
      return RoleTypeEnum.SYSTEM;
    }
    if (classTxt.includes('time--')) {
      return RoleTypeEnum.SYSTEM;
    }

    return RoleTypeEnum.OTHER;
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

  async checkHelpButton() {
    const helpButton = this.page.locator(
      "[class*='douyin-creator-pc-master__button douyin-creator-pc-master__button-next shepherd-button']",
    );
    if (await helpButton.count()) {
      await helpButton.first().click();
    }
  }
}
