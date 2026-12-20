import { JSDOM } from 'jsdom';
import { BrowserContext, Page, Locator } from 'playwright';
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
  IGetGenericConfigFunc,
  IGetDefaultReplyFunc,
} from '../../types';
import { matcheTargetUrl } from '../../utils/playwright';

export class Xiaohongshu extends StrategyLifecycle {
  page: Page;

  instance_id: number;

  log: ILogger;

  status: LifecycleStateEnum;

  context: BrowserContext;

  url: string = 'https://www.xiaohongshu.com/notification';

  waitUrls: string[] = [
    'https://www.xiaohongshu.com/notification',
    'https://www.xiaohongshu.com/explore*',
  ];

  private initPageCounter: number = 0;

  private maxInitAttempts: number = 3;

  private lastReplyTime: number = 0;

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
    this.getConfig = getConfig;
    this.getReply = getReply;
    this.getDefReply = getDefReply;
  }

  static info(): StrategyInfo {
    return {
      id: 'xiaohongshu',
      type: PlatformTypeEnum.ME_MEDIA,
      name: '小红书评论',
      avatar: 'https://www.xiaohongshu.com/favicon.ico',
      desc: '小红书分享的评论回复',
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

      // 先查找是否有登录框，如果有，等待用户登录
      const loginContainer = this.page.locator("[class='login-container']");
      if (await loginContainer.count()) {
        await this.page.waitForTimeout(1000); // 等待 1 秒
        this.log.info('等待用户登录小红书中...', this.getLogInstance());
        return;
      }

      // 否则尝试找到首页元素，点击进入
      const homefeedRecommend = this.page.locator(
        "[class='content-container']>[id='homefeed_recommend']",
      );

      if (await homefeedRecommend.count()) {
        const buttons = this.page.locator(
          "[class='link-wrapper bottom-channel']",
        );
        const buttonCount = await buttons.count();
        if (buttonCount) {
          for (let i = 0; i < buttonCount; i++) {
            const button = buttons.nth(i);
            if (await button.isVisible()) {
              await button.first().hover();
              await button.first().click();
              await this.page.waitForTimeout(1000);
              return;
            }
          }
        }
      }
    } else {
      this.initPageCounter += 1;
      await this.page.waitForTimeout(2000); // 等待 2 秒
    }
  }

  async stepRun() {
    await this.checkCurrentUrlAndSwitch();
    const cfg = await this.getConfig(Xiaohongshu.info().id, this.instance_id);
    if (cfg.autoFollow) {
      // 关注后自动回关
      await this.checkFollow();
      await this.page.waitForTimeout(1000);
    }

    // 这里操作相较其他的客服系统比较特殊
    // 它需要先去找到是否回复过这条消息，如果回复过，就不再回复
    await this.handleMessage();

    if (this.page.isClosed()) {
      return;
    }

    // 比较上次刷新时间，如果超过 10 秒，就刷新页面
    const currentTime = Date.now();
    const randomDelay = Math.floor(Math.random() * 5000) + 1000; // 随机增加1到5秒
    if (currentTime - this.lastReplyTime > 10 * 1000 + randomDelay) {
      this.lastReplyTime = currentTime;
      this.log.debug(
        `策略 ${Xiaohongshu.info().name} 刷新页面....`,
        this.getLogInstance(),
      );
      await this.page.reload();
    }

    await this.page.waitForTimeout(1000);
  }

  async handleMessage() {
    this.log.debug(
      `策略 ${Xiaohongshu.info().name} 开始处理消息....`,
      this.getLogInstance(),
    );

    const tabs = this.page.locator(
      "[class*='reds-tab-item']>[class='badge-container']",
    );

    const tabCount = await tabs.count();
    if (!tabCount) {
      return;
    }

    for (let i = 0; i < tabCount; i++) {
      const tab = tabs.nth(i);
      if (
        ((await tab.textContent()) || '').includes('评论和@') &&
        (await tab.isVisible())
      ) {
        await tab.first().hover();
        await tab.first().click();
        await this.page.waitForTimeout(1000);
        break;
      }
    }

    const messages = this.page.locator('div.container>div.main');
    const messageCount = await messages.count();
    if (!messageCount) {
      return;
    }

    // 只检查前三个消息
    const recentMessages = (await messages.nth(0).isVisible())
      ? [messages.nth(0)]
      : [];

    if (messageCount > 1) recentMessages.push(messages.nth(1));
    if (messageCount > 2) recentMessages.push(messages.nth(2));

    for (const message of recentMessages) {
      const userInfo = message.locator('div.user-info>a');
      if (!(await userInfo.count())) {
        continue;
      }

      const userName = (await userInfo.textContent()) || '';
      const interactionContent = message.locator('div.interaction-content');

      // 检查是否是合法的消息
      if (!(await interactionContent.isVisible())) {
        return;
      }

      const content = (await interactionContent.textContent()) || '';

      const hasReplied = await this.checkHasReply(
        interactionContent,
        userName,
        content,
      );

      if (hasReplied) {
        continue;
      }

      const ctx = this.createCtx();
      ctx.set(CTX_USERNAME, userName);
      const messageEs: MessageDTO[] = [
        {
          sender: userName,
          role: RoleTypeEnum.OTHER,
          content,
          type: MsgTypeEnum.TEXT,
        },
      ];

      const reply = await this.getReply(ctx, messageEs);
      if (reply.type === MsgTypeEnum.NO_REPLY) {
        return;
      }

      // 点击回复
      const replyBtn = message.locator('.action-text');
      if (!(await replyBtn.count())) {
        return;
      }

      await replyBtn.first().hover();
      await replyBtn.first().click();

      // 输入回复
      const inputBox = message.locator('.comment-input');
      if (await inputBox.count()) {
        reply.content = reply.content.replace('\n', '');
        reply.content = this.removeNonBmpCharacters(reply.content);
        await inputBox.fill(reply.content);
        const submitBtn = message.locator('button.submit');
        if (await submitBtn.count()) {
          await submitBtn.first().hover();
          await submitBtn.first().click();
        }

        await this.page.waitForTimeout(1000);
      }
    }
  }

  async checkFollow() {
    this.log.debug(
      `策略 ${Xiaohongshu.info().name} 正在检查关注列表....`,
      this.getLogInstance(),
    );

    const tabs = this.page.locator(
      "[class='reds-tab-item tab-item']>[class='badge-container']",
    );
    const tabCount = await tabs.count();
    if (!tabCount) {
      return;
    }

    for (let i = 0; i < tabCount; i++) {
      const tab = tabs.nth(i);
      if (
        ((await tab.textContent()) || '').includes('新增关注') &&
        (await tab.isVisible())
      ) {
        await tab.first().hover();
        await tab.first().click();
        await this.page.waitForTimeout(1000);
        break;
      }
    }

    // 获取关注列表
    const follows = this.page.locator(
      "div.extra button[class='reds-button-new follow-button large primary follow-button']",
    );
    const followCount = await follows.count();
    if (!followCount) {
      return;
    }

    for (let i = 0; i < followCount; i++) {
      const follow = follows.nth(i);
      await follow.hover();
      await follow.click();
      await this.page.waitForTimeout(1000);
    }
  }

  private removeNonBmpCharacters(content: string): string {
    // 移除非 BMP 字符的正则表达式
    return content.replace(/[\u{10000}-\u{10FFFF}]/gu, '');
  }

  async checkHasReply(
    interactionContent: Locator,
    userName: string,
    content: string,
  ): Promise<boolean> {
    try {
      await interactionContent.first().hover();
      await interactionContent.first().click();

      try {
        await this.page
          .locator("[class='interaction-container']")
          .waitFor({ state: 'visible', timeout: 5000 });
      } catch (e) {
        return true;
      }

      const interactionContainer = this.page.locator(
        "[class='interaction-container']",
      );
      if (!(await interactionContainer.count())) {
        return true;
      }

      const commentsContainer = interactionContainer.locator(
        "[class='comments-container']",
      );

      if (!(await commentsContainer.count())) {
        return true;
      }

      const cachedHtml = await commentsContainer.innerHTML();
      const dom = new JSDOM(cachedHtml);
      const doc = dom.window.document;

      const commentsList = Array.from(doc.querySelectorAll('.parent-comment'));
      if (!commentsList) {
        return true;
      }

      let target = null;
      for (const comment of commentsList) {
        const commentName = comment.querySelector('.name');
        if (!commentName) {
          continue;
        }

        const commentContent = comment.querySelector('.content');
        if (!commentContent) {
          continue;
        }

        if (
          commentName.textContent === userName &&
          commentContent.textContent === content
        ) {
          target = comment;
          break;
        }
      }

      if (!target) {
        return true;
      }

      // 再去 target 里面检查是否当前用户回复过
      const authorNameEl = interactionContainer.locator(
        '.author-container .username',
      );

      if (!(await authorNameEl.count())) {
        return true;
      }

      // 从 target 里面找到所有的 name
      const names = target.querySelectorAll('.name');
      if (!names) {
        return true;
      }

      // 检查是否已经回复过
      const authorName = await authorNameEl.textContent();
      for (const name of names) {
        if (name.textContent === authorName) {
          return true;
        }
      }

      return false;
    } catch (e) {
      this.log.warn(
        `检查是否已经回复过时发生异常：${e}`,
        this.getLogInstance(),
      );
      return true;
    } finally {
      await this.closeInteractionContainer();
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

  async closeInteractionContainer() {
    // # 点击 .close-circle 关闭回复框
    const closeBtn = this.page.locator('.close-circle');
    if (await closeBtn.count()) {
      await closeBtn.first().hover();
      await closeBtn.first().click();
      await this.page.waitForTimeout(1000);
    }
  }
}
