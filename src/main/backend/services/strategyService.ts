import crypto from 'crypto';
import axios from 'axios';
import os from 'os';
import path from 'path';
import { chromium, BrowserContext, Browser } from 'playwright';
import { Mutex } from 'async-mutex';
import { getChromePath } from '../../utils/playwright';
import { Lifecycle, StrategyLifecycle } from '../../platforms/base';
import { Douyin } from '../../platforms/douyin';
import { DouyinMp } from '../../platforms/douyin_mp';
import { Jinritemai } from '../../platforms/jinritemai';
import { Pinduoduo } from '../../platforms/pinduoduo';
import { Weibo } from '../../platforms/weibo';
import { Xiaohongshu } from '../../platforms/xiaohongshu';
import { XiaohongshuPro } from '../../platforms/xiaohongshu_pro';
import { Zhihu } from '../../platforms/zhihu';
import { Bilibili } from '../../platforms/bilibili';
import { Qianniu } from '../../platforms/qianniu';
import { Wechat } from '../../platforms/wechat';
import { Wecom } from '../../platforms/wecom';
import { Jinmai } from '../../platforms/jinmai';
import { XiaohongshuEva } from '../../platforms/xiaohongshu_eva';
import { LoggerService } from './loggerService';
import { MessageService } from './messageService';
import PluginService from './pluginService';
import { ConfigService } from './configService';
import { MessageController } from '../controllers/messageController';
import { PluginDefaultRunCode } from '../constants';
import {
  StrategyServiceStatusEnum,
  StrategyInfo,
  MessageDTO,
  Context,
  ReplyDTO,
  IGetReplyFunc,
  IGetDefaultReplyFunc,
  GenericConfig,
  LLMConfig,
} from '../../types';
import { Instance } from '../entities/instance';
import G_V from '../../platforms/globalState';
import { DispatchService } from './dispatchService';
import bus from '../../utils/bus';
import { Response } from '../../types/lazytools.d';

const mutex = new Mutex();

const downloadPath = path.join(os.homedir(), 'Downloads');

export class StrategyService {
  private strategies: Lifecycle[] = [];

  private contextMap: Map<string, BrowserContext> = new Map();

  private contextToTypeMap: Map<string, Set<string>> = new Map();

  private contextToInstancesMap: Map<string, Set<number>> = new Map();

  private browser: Browser | null = null;

  private status: StrategyServiceStatusEnum = StrategyServiceStatusEnum.STOPPED;

  constructor(
    private log: LoggerService,
    private configService: ConfigService,
    private messageService: MessageService,
    private messageController: MessageController,
    private pluginService: PluginService,
    private dispatchService: DispatchService,
  ) {
    this.log = log;
    this.configService = configService;
    this.messageService = messageService;
    this.messageController = messageController;
    this.pluginService = pluginService;
    this.dispatchService = dispatchService;

    this.dispatchService.init(
      this.getReply.bind(this),
      this.getDefaultReply.bind(this),
    );

    this.listenKeyboard();
  }

  listenKeyboard() {
    bus.on('systeam:has_paused', async () => {
      await this.configService.pausedKeyDowHandler();
      this.dispatchService.receiveBroadcast({
        event: 'has_paused',
        data: {},
      });
    });
  }

  async getAppInfos(): Promise<StrategyInfo[]> {
    // 本版本只提供抖店，且不依赖任何外部 SaaS 配置接口
    return [{ ...Jinritemai.info(), impl: true }];
  }

  private async getAppInfosLegacy(): Promise<StrategyInfo[]> {
    const cfg = await this.configService.getConfigByType<LLMConfig>({
      type: 'llm',
      appId: undefined,
      instanceId: undefined,
    });

    let impl = false;
    if (cfg.lazyToken) {
      const userInfo = await getUserInfo(cfg.lazyToken);
      console.log('cfg.lazyToken', userInfo);
      // 检查 userInfo.membership 是否是字符串，如果是字符串，还需要序列化
      if (typeof userInfo.membership === 'string') {
        userInfo.membership = JSON.parse(userInfo.membership);
      }

      if (userInfo.membership && userInfo.membership.vipLevel !== 'Free') {
        // 还需要判断是否已经过期
        const expirationDate = new Date(userInfo.membership.expirationDate);
        const now = new Date();
        if (expirationDate > now) {
          impl = true;
        }
      }
    }

    const appClasses = [
      Wechat,
      Qianniu,
      // Wecom,
      Douyin,
      DouyinMp,
      Jinritemai,
      Pinduoduo,
      Weibo,
      XiaohongshuEva,
      Xiaohongshu,
      Zhihu,
      XiaohongshuPro,
      Bilibili,
      Jinmai,
    ];

    const lazyConfig = await getLazyConfig();
    if (!lazyConfig?.vipPlans?.enable) {
      // 本版本只保留抖店
      return appClasses
        .filter((AppClass) => AppClass.info().id === 'jinritemai')
        .map((AppClass) => {
          const info = AppClass.info();
          return { ...info, impl: true };
        });
    }

    return appClasses.map((AppClass) => {
      const info = AppClass.info();
      if (
        info.id === Wechat.info().id ||
        info.id === Bilibili.info().id ||
        info.id === Zhihu.info().id ||
        info.id === Weibo.info().id
      ) {
        return { ...info, impl: true };
      }

      return { ...info, impl };
    });
  }

  // simple factory
  private createStrategy(
    type: string,
    instance_id: number,
    context: BrowserContext,
  ): Lifecycle {
    const commonParams: [
      BrowserContext,
      number,
      typeof this.log,
      IGetReplyFunc,
      IGetDefaultReplyFunc,
    ] = [
      context,
      instance_id,
      this.log,
      this.getReply.bind(this),
      this.getDefaultReply.bind(this),
    ];

    switch (type) {
      case Douyin.info().id:
        return new Douyin(...commonParams);
      case DouyinMp.info().id:
        return new DouyinMp(...commonParams);
      case Bilibili.info().id:
        return new Bilibili(...commonParams);
      case Jinritemai.info().id:
        return new Jinritemai(
          context,
          instance_id,
          this.log,
          this.getGenericConfig.bind(this),
          this.getReply.bind(this),
          this.getDefaultReply.bind(this),
        );
      case Pinduoduo.info().id:
        return new Pinduoduo(
          context,
          instance_id,
          this.log,
          this.getGenericConfig.bind(this),
          this.getReply.bind(this),
          this.getDefaultReply.bind(this),
        );
      case Weibo.info().id:
        return new Weibo(...commonParams);
      case Xiaohongshu.info().id:
        return new Xiaohongshu(
          context,
          instance_id,
          this.log,
          this.getGenericConfig.bind(this),
          this.getReply.bind(this),
          this.getDefaultReply.bind(this),
        );
      case XiaohongshuPro.info().id:
        return new XiaohongshuPro(...commonParams);
      case Zhihu.info().id:
        return new Zhihu(...commonParams);
      case XiaohongshuEva.info().id:
        return new XiaohongshuEva(
          instance_id,
          this.log,
          this.getReply.bind(this),
          this.getDefaultReply.bind(this),
        );
      case Qianniu.info().id:
        return new Qianniu(
          instance_id,
          this.log,
          this.getGenericConfig.bind(this),
          this.dispatchService.action.bind(this.dispatchService),
          this.dispatchService.stop.bind(this.dispatchService),
        );
      case Wechat.info().id:
        return new Wechat(
          instance_id,
          this.log,
          this.dispatchService.action.bind(this.dispatchService),
          this.dispatchService.stop.bind(this.dispatchService),
        );
      case Wecom.info().id:
        return new Wecom(
          instance_id,
          this.log,
          this.dispatchService.action.bind(this.dispatchService),
          this.dispatchService.stop.bind(this.dispatchService),
        );
      case Jinmai.info().id:
        return new Jinmai(
          instance_id,
          this.log,
          this.dispatchService.action.bind(this.dispatchService),
          this.dispatchService.stop.bind(this.dispatchService),
        );
      default:
        throw new Error(`Unsupported strategy type: ${type}`);
    }
  }

  private async getContextForType(
    type: string,
    instance_id: number,
  ): Promise<BrowserContext> {
    // 从 contextToTypeMap 找个不存在 type 的 contextId
    let contextId: string | undefined;
    for (const [id, types] of this.contextToTypeMap) {
      if (!types.has(type)) {
        contextId = id;
        break;
      }
    }

    let context: BrowserContext | undefined;

    if (contextId) {
      context = this.contextMap.get(contextId);
      if (context) {
        const instances = this.contextToInstancesMap.get(contextId);
        if (instances && !instances.has(instance_id)) {
          // Type exists in context, but instance doesn't. Add instance to existing context.
          instances.add(instance_id);
          this.contextToTypeMap.get(contextId)?.add(type);
          return context;
        }
      }
    }

    const cfg = await this.configService.getConfigByType<GenericConfig>({
      type: 'generic',
      appId: undefined,
      instanceId: undefined,
    });

    let chromePath;
    if (cfg.chromePath && cfg.chromePath.trim() !== '') {
      chromePath = cfg.chromePath.trim();
    } else {
      chromePath = await getChromePath();
    }

    if (!chromePath) {
      throw new Error('Chrome path not found');
    }

    if (!this.browser || !this.browser.isConnected()) {
      this.browser = await chromium.launch({
        executablePath: chromePath,
        headless: false,
        args: [
          '--no-sandbox',
          '--ignore-certificate-errors',
          '--ignore-ssl-errors',
          '--start-maximized',
          '--disable-blink-features=AutomationControlled',
          '--disable-infobars',
          ...(process.env.COCS_CDP_PORT
            ? [`--remote-debugging-port=${process.env.COCS_CDP_PORT}`]
            : []),
        ],
      });
    }

    context = await this.browser.newContext({
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/88.0.4324.150 Safari/537.36',
      viewport: null,
      strictSelectors: false,
      acceptDownloads: true,
    });

    // 当触发下载事件时，将文件保存到下载目录
    context.on('page', (page) => {
      page.on('download', async (download) => {
        const suggestedPath = path.join(
          downloadPath,
          download.suggestedFilename(),
        );
        await download.saveAs(suggestedPath);
        this.log.log(`Downloaded to: ${suggestedPath}`);
      });
    });

    const newContextId = crypto.randomUUID();
    this.contextMap.set(newContextId, context);
    this.contextToTypeMap.set(newContextId, new Set([type]));
    this.contextToInstancesMap.set(newContextId, new Set([instance_id]));

    return context;
  }

  private async getReply(ctx: Context, msgs: MessageDTO[]): Promise<ReplyDTO> {
    let reply: ReplyDTO;

    // 检查是否使用插件
    const cfg = await this.configService.get(ctx);
    await this.messageService.extractMsgInfo(cfg, ctx, msgs);

    try {
      if (cfg.use_plugin && cfg.plugin_id) {
        reply = await this.pluginService.executePlugin(
          cfg.plugin_id,
          ctx,
          msgs,
        );

        this.log.info(`使用自定义插件回复: ${reply.content}`);
      } else {
        const reply_data = await this.pluginService.executePluginCode(
          PluginDefaultRunCode,
          ctx,
          [],
          msgs,
        );

        reply = reply_data.data;
      }
    } catch (error) {
      console.error('Failed to execute plugin', error);
      this.log.error(
        `回复失败: ${
          error instanceof Error ? error.message : String(error)
        }，使用默认回复`,
      );

      reply = await this.messageService.getDefaultReply(cfg);
    }

    // 回复后保存消息
    if (reply.type !== 'NO_REPLY') {
      await this.messageController.saveMessages(ctx, reply, msgs);
    }

    return reply;
  }

  private async getDefaultReply(ctx: Context): Promise<ReplyDTO> {
    const cfg = await this.configService.get(ctx);
    const reply = await this.messageService.getDefaultReply(cfg);
    return reply;
  }

  private async getGenericConfig(
    appId: string,
    instanceId: number,
  ): Promise<GenericConfig> {
    const cfg = await this.configService.getConfigByType<GenericConfig>({
      appId,
      instanceId: String(instanceId),
      type: 'generic',
    });
    return cfg;
  }

  async setup() {
    // eslint-disable-next-line no-constant-condition
    while (true) {
      try {
        for (const strategy of this.strategies) {
          if (this.status === StrategyServiceStatusEnum.STOPPED) {
            break;
          }

          try {
            await strategy.action();
            await strategy.saveStorageState();
          } catch (e) {
            if (this.isPageClosedError(e)) {
              console.error(
                'Page, context or browser was closed during strategy execution',
              );
              this.log.error(
                '执行策略时页面、上下文或浏览器已关闭',
                strategy.getLogInstance(),
              );

              await this.reset();
              break;
            }

            console.error(`Strategy error: ${e}`);
            this.log.error(
              `策略执行时发生异常：${e}`,
              strategy.getLogInstance(),
            );
          }
        }

        await new Promise((resolve) => setTimeout(resolve, 2000));
      } catch (e) {
        console.error(`Setup error: ${e}`);
      }
    }
  }

  async reset() {
    for (const strategy of this.strategies) {
      await strategy.stop();
    }

    if (this.browser) {
      await this.browser.close();
    }

    this.strategies = [];
    this.contextMap.clear();
    this.contextToTypeMap.clear();
    this.contextToInstancesMap.clear();
  }

  async addTask(type: string, instance_id: number) {
    if (this.strategies.some((s) => s.instance_id === instance_id)) {
      console.warn(`Task with instance_id ${instance_id} already exists.`);
      return;
    }

    const context = await this.getContextForType(type, instance_id);
    const strategy = this.createStrategy(type, instance_id, context);
    this.strategies.push(strategy);

    await strategy.loadStorageState();
    await strategy.start();
  }

  async removeTask(instance_id: number, isDelete: boolean = false) {
    const strategyIndex = this.strategies.findIndex(
      (s) => s.instance_id === instance_id,
    );
    if (strategyIndex === -1) {
      console.warn(`Task with instance_id ${instance_id} not found.`);
      return;
    }

    const strategy = this.strategies[strategyIndex];
    await strategy.saveStorageState();
    await strategy.stop();

    // 如果是删除任务，需要删除任务的 Session 数据
    if (isDelete) {
      await strategy.deleteStorageState();
    }

    this.strategies.splice(strategyIndex, 1);

    const contextId = Array.from(this.contextToInstancesMap.entries()).find(
      ([, instances]) => instances.has(instance_id),
    )?.[0];

    if (contextId) {
      const instances = this.contextToInstancesMap.get(contextId);
      if (instances) {
        instances.delete(instance_id);
        if (instances.size === 0) {
          // No more instances using this context, close it
          const context = this.contextMap.get(contextId);
          if (context) {
            await context.close();
            this.contextMap.delete(contextId);
            this.contextToTypeMap.delete(contextId);
            this.contextToInstancesMap.delete(contextId);
          }
        } else {
          // Remove type from context
          const types = this.contextToTypeMap.get(contextId);
          if (types) {
            const { id } = (
              Object.getPrototypeOf(
                strategy.constructor,
              ) as typeof StrategyLifecycle
            ).info();
            types.delete(id);
            this.contextToTypeMap.set(contextId, types);
          }
        }
      }
    }

    // Close browser if no more contexts are left
    if (this.contextMap.size === 0 && this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  async syncConfig(): Promise<boolean> {
    try {
      const driverConfig = await this.configService.getConfigByType({
        appId: undefined,
        instanceId: undefined,
        type: 'driver',
      });

      if (!driverConfig) {
        return false;
      }

      let isPaused = false;
      if ('hasPaused' in driverConfig) {
        isPaused = driverConfig.hasPaused || false;
      }

      const genericConfig = await this.configService.getConfigByType({
        appId: undefined,
        instanceId: undefined,
        type: 'generic',
      });

      if (!genericConfig) {
        return false;
      }

      let wordKey = '';
      if ('truncateWordKey' in genericConfig) {
        wordKey = genericConfig.truncateWordKey || '';
      }

      let wordCount = 210;
      if ('truncateWordCount' in genericConfig) {
        wordCount = genericConfig.truncateWordCount || 210;
      }

      let maxContextCount = 20;
      if ('contextCount' in genericConfig) {
        maxContextCount = genericConfig.contextCount || 20;
      }

      let xiaohongshuEvaPath = '';
      if ('xiaohongshuEvaPath' in genericConfig) {
        xiaohongshuEvaPath = genericConfig.xiaohongshuEvaPath || '';
      }

      this.status = isPaused
        ? StrategyServiceStatusEnum.STOPPED
        : StrategyServiceStatusEnum.RUNNING;

      G_V.truncateWordKey = wordKey;
      G_V.truncateWordCount = wordCount;
      G_V.xiaohongshuEvaPath = xiaohongshuEvaPath || '';
      G_V.status = this.status;
      G_V.contextCount = maxContextCount;

      const instances = await Instance.findAll();

      await this.updateTasks(instances);
      return true;
    } catch (error) {
      console.error('Failed to sync config', error);
      return false;
    }
  }

  async updateTasks(tasks: Instance[]) {
    const release = await mutex.acquire();
    try {
      const oldTasks = this.strategies.map((s) => s.instance_id);
      const newActiveTasks = tasks.filter((t) => !t.is_paused).map((t) => t.id);
      const newPausedTasks = tasks.filter((t) => t.is_paused).map((t) => t.id);

      // 处理需要删除的任务
      const toDelete = oldTasks.filter(
        (t) => !newActiveTasks.includes(t) && !newPausedTasks.includes(t),
      );
      for (const taskId of toDelete) {
        await this.removeTask(taskId, true);
      }

      // 处理需要暂停的任务
      const toPause = oldTasks.filter((t) => newPausedTasks.includes(t));
      for (const taskId of toPause) {
        await this.removeTask(taskId, false);
      }

      // 添加新的活跃任务
      const toAdd = newActiveTasks.filter((t) => !oldTasks.includes(t));
      for (const taskId of toAdd) {
        const task = tasks.find((t) => t.id === taskId);
        if (task) {
          await this.addTask(task.app_id, task.id);
        }
      }

      return tasks;
    } finally {
      release();
    }
  }

  isPageClosedError(error: unknown): boolean {
    return (
      error instanceof Error &&
      error.message.includes('Target page, context or browser has been closed')
    );
  }
}

async function getUserInfo(token: string) {
  const data = await axios.get<
    Response<{
      _id: string;
      username: string;
      avatar: string;
      timezone: string;
      promotionRate: number;
      openaiAccount: null;
      team: {
        userId: string;
        teamId: string;
        teamName: string;
        memberName: string;
        avatar: string;
        balance: number;
        tmbId: string;
        role: string;
        status: string;
        defaultTeam: boolean;
        canWrite: boolean;
        maxSize: number;
      };
      membership: {
        vipLevel: string;
        expirationDate: string;
      };
    }>
  >('https://chat.lazaytools.top/api/user/account/tokenLogin', {
    headers: {
      Token: token,
    },
  });

  if (data.data.code === 200) {
    return data.data.data;
  }

  throw new Error(data.data.message);
}

async function getLazyConfig() {
  const data = await axios.get<
    Response<{
      vipPlans: {
        enable: boolean;
      };
    }>
  >('https://chat.lazaytools.top/api/common/system/vipInfo');
  if (data.data.code === 200) {
    return data.data.data;
  }

  throw new Error(data.data.message);
}
