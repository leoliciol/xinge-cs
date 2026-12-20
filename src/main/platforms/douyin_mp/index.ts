import { JSDOM } from 'jsdom';
import { BrowserContext, Page, Locator } from 'playwright';
import { StrategyLifecycle } from '../base';
import { matcheTargetUrl, uploadFile } from '../../utils/playwright';
import {
  LifecycleStateEnum,
  PlatformTypeEnum,
  EnvironmentTypeEnum,
  RoleTypeEnum,
  MsgTypeEnum,
  StrategyInfo,
  MessageDTO,
  IGetReplyFunc,
  IGetDefaultReplyFunc,
  ILogger,
} from '../../types';
import { CTX_USERNAME } from '../../backend/constants';
import G_V from '../globalState';

export class DouyinMp extends StrategyLifecycle {
  status: LifecycleStateEnum;

  context: BrowserContext;

  page: Page;

  instance_id: number;

  log: ILogger;

  url: string =
    'https://e.douyin.com/site/douyin-mp/operation-center/im-manage/imchat/workspace';

  private initPageCounter: number = 0;

  private maxInitAttempts: number = 3;

  private waitUrls: string[] = [
    'https://e.douyin.com/site/douyin-mp/operation-center/im-manage/imchat/workspace*',
    'https://e.douyin.com/site/douyin-mp/login*',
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
    this.getDefReply = getDefReply;
  }

  static info(): StrategyInfo {
    return {
      id: 'douyin_mp',
      type: PlatformTypeEnum.ME_MEDIA,
      name: '抖音企业号',
      avatar: 'https://buyin.jinritemai.com/favicon.ico',
      desc: '抖音企业号自动化客服',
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
      this.log.info('等待用户登录抖音企业号中...', this.getLogInstance());
    } else {
      this.initPageCounter += 1;
      await this.page.waitForTimeout(2000); // 等待 2 秒
    }
  }

  async stepRun() {
    await this.checkCurrentUrlAndSwitch();
    await this.handleMessage();
    await this.handleCustomersNotifications();
  }

  async handleCustomersNotifications() {
    this.log.debug(
      `策略 ${DouyinMp.info().name} 开始检查新的客户通知....`,
      this.getLogInstance(),
    );

    const users = this.page.locator(
      'div.semi-badge-primary.semi-badge-solid.semi-badge-rightTop.semi-badge-count',
    );

    const count = await users.count();
    this.log.debug(
      `策略 ${DouyinMp.info().name} 获取到新用户 ${count} 个....`,
      this.getLogInstance(),
    );

    for (let i = 0; i < count; i++) {
      const user = users.nth(i);
      if (!(await user.isVisible())) continue;

      const parent = user.locator('xpath=..');
      if (!(await parent.isVisible())) continue;

      await user.first().click();
      await this.handleMessage();
    }
  }

  async send_reply_in_parts(chat_input: Locator, reply_content: string) {
    if (chat_input) {
      const max_length = G_V.truncateWordCount;
      const split_key = G_V.truncateWordKey;

      const parts = split_key
        ? reply_content.split(new RegExp(`(${split_key})`))
        : reply_content.match(new RegExp(`.{1,${max_length}}`, 'g')) || [];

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
      `策略 ${DouyinMp.info().name} 开始处理消息....`,
      this.getLogInstance(),
    );

    const messageBox = this.page.locator("div[class*='messageList']");
    if (!(await messageBox.count())) return;

    const usernameElement = this.page.locator(
      "strong[class*='semi-typography title--']",
    );
    if (!(await usernameElement.count())) return;

    const username = await usernameElement.innerText();

    const cachedHtml = await messageBox.innerHTML();
    const dom = new JSDOM(cachedHtml);
    const doc = dom.window.document;

    const messages = Array.from(
      doc.querySelectorAll("div[class='oo-block']>div"),
    );

    if (!messages.length) return;

    const last_some_messages = messages.slice(-G_V.contextCount);
    const last_message = last_some_messages[last_some_messages.length - 1];
    const role = await this.check_role(last_message);

    if (role === RoleTypeEnum.SELF) return;

    const messageData: MessageDTO[] = [];
    for (const message of last_some_messages) {
      const contentVal = await this.extract_content(message);
      messageData.push({
        sender: username,
        role,
        content: contentVal,
        type: MsgTypeEnum.TEXT,
      });
    }

    const ctx = this.createCtx();
    ctx.set(CTX_USERNAME, username);
    let reply = await this.getReply(ctx, messageData);

    if (reply.type === MsgTypeEnum.IMAGE) {
      try {
        await uploadFile(this.page, "input[type='file']", reply.content);
        return;
      } catch (e) {
        this.log.error(`发送图片失败：${e}`);
        reply = await this.getDefReply(ctx);
      }
    } else if (reply.type === MsgTypeEnum.NO_REPLY) {
      return;
    }

    const chat_input = this.page.locator("div[class*='semi-input-textarea']");
    if (chat_input) {
      await this.send_reply_in_parts(chat_input, reply.content);
    }
  }

  async extract_content(message: Element): Promise<string> {
    const img = message.querySelector("div[class*='bubble--'] img");
    if (img) {
      return img.getAttribute('src') || '';
    }

    const text_v = message.querySelector("div[class*='plain--']>span");
    if (text_v) {
      return text_v.textContent || '';
    }

    return message.textContent || '';
  }

  async check_role(message: Element): Promise<RoleTypeEnum> {
    const classTxt = message.getAttribute('class');
    if (!classTxt) return RoleTypeEnum.OTHER;

    if (classTxt.includes('me--')) {
      return RoleTypeEnum.SELF;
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
}
