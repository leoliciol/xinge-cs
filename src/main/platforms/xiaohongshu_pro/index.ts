import { JSDOM } from 'jsdom';
import { BrowserContext, Page } from 'playwright';
import { StrategyLifecycle } from '../base';
import { CTX_USERNAME } from '../../backend/constants';
import {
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
} from '../../types';
import { matcheTargetUrl, uploadFile } from '../../utils/playwright';
import G_V from '../globalState';

export class XiaohongshuPro extends StrategyLifecycle {
  // ### 小红书平台支持

  // 发送关联链接(笔记、商品)，可以使用以下规则编写回复：

  // \`\`\`
  // 【g-数字】：关联商品
  // 【n-数字】：关联笔记

  // 这个数字是商品或者笔记所在页面的排序
  // \`\`\`

  // 例如：【g-1】是指第一条关联商品，【n-2】是第二条关联笔记，

  // 如果要连发两条后再混着一条文案回复可以这样写: \`【g-1】|【n-2】|你好\`，这样就会先发送 【g-1】商品，然后发送【n-2】商品，最后发送“你好”。

  page: Page;

  instance_id: number;

  log: ILogger;

  status: LifecycleStateEnum;

  context: BrowserContext;

  url = 'https://pro.xiaohongshu.com/enterprise/message/reply';

  waitUrls = [
    'https://pro.xiaohongshu.com/enterprise/message/reply',
    'https://pro.xiaohongshu.com/ares/login*',
    'https://pro.xiaohongshu.com/login*',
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
      id: 'xiaohongshu_pro',
      type: PlatformTypeEnum.ME_MEDIA,
      name: '小红书私信',
      avatar: 'https://www.xiaohongshu.com/favicon.ico',
      desc: '小红书私信平台',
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
      this.log.info('等待用户登录小红书中...', this.getLogInstance());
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
      `策略 ${XiaohongshuPro.info().name} 开始检查消息....`,
      this.getLogInstance(),
    );
    const users = this.page.locator('.contact-meta');
    const usersCount = await users.count();
    if (!usersCount) {
      return;
    }

    // 为了避免太多消息，这里只取最新的 3 条
    const latestUsers = (await users.nth(0).isVisible()) ? [users.nth(0)] : [];
    if (usersCount > 1) {
      latestUsers.push(users.nth(1));
    }
    if (usersCount > 2) {
      latestUsers.push(users.nth(2));
    }

    for (const user of latestUsers) {
      if (!(await user.isVisible())) {
        continue;
      }

      await user.first().hover();
      await user.first().click();
      await this.handleMessage();
    }
  }

  async handleMessage() {
    this.log.debug(
      `策略 ${XiaohongshuPro.info().name} 开始处理消息....`,
      this.getLogInstance(),
    );

    const messageBox = this.page.locator("[class*='message-list window-body']");
    if (!(await messageBox.isVisible())) {
      return;
    }

    const username = this.page.locator("div[class*='window-header']>span");
    if (!(await username.isVisible())) {
      return;
    }

    const usn = (await username.textContent()) || '';
    const ctx = this.createCtx();
    ctx.set(CTX_USERNAME, usn);

    const cachedHtml = await messageBox.innerHTML();
    const dom = new JSDOM(cachedHtml);
    const doc = dom.window.document;

    const messageEles = Array.from(doc.querySelectorAll('.message-item'));
    if (!messageEles.length) {
      return;
    }

    const lastMessage = messageEles[messageEles.length - 1];
    const rl = await this.checkRole(lastMessage);
    if (rl === RoleTypeEnum.SELF) {
      return;
    }

    const lastSomeMessages = messageEles.slice(-Number(G_V.contextCount));

    const messages: MessageDTO[] = [];
    for (const message of lastSomeMessages) {
      const role = await this.checkRole(message);
      const { content: contentVal, type: msgType } =
        await this.extractContent(message);

      messages.push({
        sender: usn,
        role,
        type: msgType,
        content: contentVal,
      });
    }

    if (!messages.length) {
      return;
    }

    let reply = await this.getReply(ctx, messages);
    if (reply.type === MsgTypeEnum.IMAGE) {
      try {
        await uploadFile(this.page, "input[type='file']", reply.content);
        await this.page.waitForTimeout(2000);
        return;
      } catch (e) {
        this.log.error(`发送图片失败：${e}`, this.getLogInstance());
        reply = await this.getDefReply(ctx);
      }
    } else if (reply.type === MsgTypeEnum.NO_REPLY) {
      return;
    }

    // 开始检查回答是否满足下面的规则
    await this.parseAndSendActions(ctx, reply.content);
  }

  async checkRole(messageEle: Element): Promise<RoleTypeEnum> {
    const tmp = messageEle.querySelector('.message-detail');
    if (!tmp) {
      return RoleTypeEnum.SELF;
    }

    const classTxt = tmp.getAttribute('class');
    if (!classTxt) {
      return RoleTypeEnum.SELF;
    }

    return classTxt.includes('is-self')
      ? RoleTypeEnum.SELF
      : RoleTypeEnum.OTHER;
  }

  async extractContent(message: Element): Promise<{
    content: string;
    type: MsgTypeEnum;
  }> {
    // 尝试提取图片内容
    const img = message.querySelector('.image-content>img');
    if (img) {
      const srcTxt = img.getAttribute('src') || '';
      return { content: srcTxt, type: MsgTypeEnum.IMAGE };
    }

    // 尝试提取商品信息
    const goods = message.querySelector('.item-preview_wrapper');
    if (goods) {
      const goodsDesc = goods.querySelector('.item-preview_desc>p');
      if (goodsDesc) {
        const vvv = goodsDesc.textContent || '';
        return { content: vvv.trim(), type: MsgTypeEnum.IMAGE };
      }
    }

    // 尝试提取笔记预览信息
    const av = message.querySelector('.note-preview_wrapper');
    if (av) {
      const avDesc = av.querySelector('.note-preview_content>p');
      if (avDesc) {
        return { content: avDesc.textContent || '', type: MsgTypeEnum.IMAGE };
      }
    }

    // 默认返回文本信息
    const textV = message.querySelector('.text-content span');
    if (!textV) {
      return { content: '', type: MsgTypeEnum.TEXT };
    }

    return { content: textV.textContent || '', type: MsgTypeEnum.TEXT };
  }

  private async parseAndSendActions(
    ctx: Context,
    inputStr: string,
  ): Promise<void> {
    // 分割输入字符串，以 "|" 为分隔符
    const actions = inputStr.split('|');

    for (const action of actions) {
      // 去除空白字符并检查是否是关联商品或笔记
      const trimmedAction = action.trim();
      if (trimmedAction.startsWith('【') && trimmedAction.endsWith('】')) {
        const [linkType, indexStr] = trimmedAction.slice(1, -1).split('-');
        const index = parseInt(indexStr, 10); // 将数字字符串转换为整数
        await this.selectLink(ctx, linkType, index);
      } else {
        // 发送文本消息
        await this.sendMessage(trimmedAction);
      }

      await this.page.waitForTimeout(1000); // 等待 2 秒
    }
  }

  private async sendMessage(message: string): Promise<void> {
    const chatInput = this.page.locator("[class='input-area']");
    if (!(await chatInput.isVisible())) {
      return;
    }

    await chatInput.focus();
    await chatInput.fill(message);
    await chatInput.press('Enter');
  }

  private async selectLink(
    ctx: Context,
    linkType: string,
    index: number,
  ): Promise<void> {
    this.log.debug(
      `选择 ${linkType === 'g' ? '商品' : '笔记'} 位于索引: ${index}`,
      this.getLogInstance(),
    );

    const linkBtn = this.page.locator("[class='bind-action']");
    if (!(await linkBtn.isVisible())) {
      this.log.error('未找到关联链接按钮', this.getLogInstance());

      const reply = await this.getDefReply(ctx);
      await this.sendMessage(reply.content);
      return;
    }

    // await this.env.bot.clickMouseByElement(linkBtn, 1);
    await linkBtn.first().hover();
    await linkBtn.first().click();
    await this.page.waitForTimeout(1000);

    if (linkType === 'n') {
      const tab1 = this.page.locator("[class='tab-box'] > div:first-child");
      if (await tab1.isVisible()) {
        await tab1.first().hover();
        await tab1.first().click();
        await this.page.waitForTimeout(500);
      }

      const table = this.page.locator(
        "[class='relation-form-modal_body'] > div:first-child",
      );

      if (await table.isVisible()) {
        const btn = table.locator(`button[type='link']:nth-child(${index})`);
        if (await btn.isVisible()) {
          await btn.first().hover();
          await btn.first().click();
          await this.page.waitForTimeout(1000); // 等待 1 秒
          const confirmBtn = this.page.locator(
            "[class='corona-button brand tight']",
          );
          if (await confirmBtn.isVisible()) {
            await confirmBtn.hover();
            await confirmBtn.click();
            return;
          }
        }
      }
    } else if (linkType === 'g') {
      const tab2 = this.page.locator("[class='tab-box'] > div:nth-child(2)");
      if (await tab2.isVisible()) {
        await tab2.first().hover();
        await tab2.first().click();
        await this.page.waitForTimeout(500);
      }

      const table = this.page.locator(
        "[class='relation-form-modal_body'] > div:nth-child(2)",
      );

      if (await table.isVisible()) {
        const btn = table.locator(`button[type='link']:nth-child(${index})`);
        if (await btn.isVisible()) {
          await btn.first().hover();
          await btn.first().click();
          await this.page.waitForTimeout(1000); // 等待 1 秒
          const confirmBtn = this.page.locator(
            "[class='corona-button brand tight']",
          );
          if (await confirmBtn.isVisible()) {
            await confirmBtn.first().hover();
            await confirmBtn.first().click();
            return;
          }
        }
      }
    }

    this.log.error('未找到对应的链接或商品', this.getLogInstance());

    const reply = await this.getDefReply(ctx);
    await this.sendMessage(reply.content);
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
