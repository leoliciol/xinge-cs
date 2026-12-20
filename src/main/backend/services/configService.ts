import axios from 'axios';
import { Config } from '../entities/config';
import { Plugin } from '../entities/plugin';
import {
  Context,
  GenericConfig,
  LLMConfig,
  AccountConfig,
  PluginConfig,
  DriverConfig,
  Variable,
} from '../../types/index';
import {
  CTX_APP_ID,
  CTX_INSTANCE_ID,
  VERSION,
  SYSTEM_KNOWLEDGE_ID,
  SYSTEM_HAS_KEYWORD_MATCH,
  SYSTEM_HAS_USE_GPT,
  SYSTEM_HAS_REPLACE,
  SYSTEM_HAS_OPEN_OCR,
  SYSTEM_HAS_USE_GOODS_APPEND,
  SYSTEM_HAS_EXTRACT_QT_CODE,
} from '../constants';
import bus from '../../utils/bus';
import { Response, AppOpenApi } from '../../types/lazytools';

export class ConfigService {
  /**
   * 取得适合当前聊天上下文的配置
   * @param ctx 聊天上下文
   * @returns
   */
  public async get(ctx: Context): Promise<Config> {
    const appId = ctx.get(CTX_APP_ID);
    const instanceId = ctx.get(CTX_INSTANCE_ID);
    const knowledgeId = ctx.get(SYSTEM_KNOWLEDGE_ID);

    let config;

    // 先查找实例配置
    if (instanceId) {
      config = await Config.findOne({
        where: { platform_id: appId, instance_id: instanceId },
      });

      // 如果实例配置存在且激活，直接返回
      if (config && config.active) {
        return this.mergeWithGlobalConfig(config);
      }
    }

    // 查找应用级别配置
    if (appId) {
      config = await Config.findOne({
        where: { platform_id: appId, instance_id: '' },
      });

      // 如果应用级别配置存在且激活，直接返回
      if (config && config.active) {
        return this.mergeWithGlobalConfig(config);
      }
    }

    // 查找全局配置
    config = await Config.findOne({
      where: { global: true },
    });

    // 如果全局配置不存在，创建一个默认的全局配置
    if (!config) {
      config = await Config.create({
        global: true,
      });
    }

    const mergeResult = await this.mergeWithGlobalConfig(config);
    if (knowledgeId) {
      const token = mergeResult.lazy_token;
      if (!token) {
        throw new Error('请先登录懒人百宝箱');
      }

      try {
        const openApiList = await getOpenApiList(knowledgeId, token);
        if (openApiList.length === 0) {
          throw new Error('请先在该知识库下创建一个 Key');
        }

        // 取第一个 Key
        const openApi = openApiList[0];

        if (openApi) {
          mergeResult.ai_use_mode = 'lazy';
          mergeResult.lazy_use_open_id = openApi.apiKey;
          mergeResult.lazy_use_app_id = openApi.appId;
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        throw new Error(`请重新登录懒人百宝箱: ${message}`);
      }
    }

    const configMappings = {
      [SYSTEM_HAS_KEYWORD_MATCH]: 'has_keyword_match',
      [SYSTEM_HAS_USE_GPT]: 'has_use_gpt',
      [SYSTEM_HAS_REPLACE]: 'has_replace',
      [SYSTEM_HAS_OPEN_OCR]: 'has_open_ocr',
      [SYSTEM_HAS_EXTRACT_QT_CODE]: 'has_extract_qt_code',
      [SYSTEM_HAS_USE_GOODS_APPEND]: 'has_use_goods_append',
    };

    Object.entries(configMappings).forEach(([key, value]) => {
      const sysConfig = ctx.get(key);
      if (sysConfig) {
        // @ts-ignore
        mergeResult[value] = sysConfig === '1';
      }
    });

    return mergeResult;
  }

  /**
   * 合并全局配置到指定配置
   * @param config 指定的配置
   * @returns 合并后的配置
   */
  private async mergeWithGlobalConfig(config: Config): Promise<Config> {
    const globalConfig = await Config.findOne({
      where: { global: true },
    });

    if (globalConfig) {
      // 合并特定的全局配置项到实例配置
      config.has_keyword_match = globalConfig.has_keyword_match;
      config.has_use_goods_append = globalConfig.has_use_goods_append;
      config.has_paused = globalConfig.has_paused;
      config.has_use_gpt = globalConfig.has_use_gpt;
      config.has_use_chatid = globalConfig.has_use_chatid;
      config.has_mouse_close = globalConfig.has_mouse_close;
      config.has_esc_close = globalConfig.has_esc_close;
      config.has_open_ocr = globalConfig.has_open_ocr;
      config.has_extract_qt_code = globalConfig.has_extract_qt_code;
      config.has_use_chatid = globalConfig.has_use_chatid;
    }

    // 检查 key 和 base_url，如果不存在则使用全局配置
    config.llm_type = config.llm_type || globalConfig?.llm_type || 'chatgpt';
    config.model = config.model || globalConfig?.model || 'gpt-3.5-turbo';
    config.key = config.key || globalConfig?.key || '';
    config.base_url = config.base_url || globalConfig?.base_url || '';
    config.ai_use_mode =
      config.ai_use_mode || globalConfig?.ai_use_mode || 'normal';
    config.coze_bot_key =
      config.coze_bot_key || globalConfig?.coze_bot_key || '';
    config.coze_bot_id = config.coze_bot_id || globalConfig?.coze_bot_id || '';
    config.lazy_use_app_id =
      config.lazy_use_app_id || globalConfig?.lazy_use_app_id || '';
    config.lazy_use_open_id =
      config.lazy_use_open_id || globalConfig?.lazy_use_open_id || '';
    config.lazy_token = config.lazy_token || globalConfig?.lazy_token || '';
    config.chrome_path = config.chrome_path || globalConfig?.chrome_path || '';
    config.xiaohongshu_eva_path =
      config.xiaohongshu_eva_path || globalConfig?.xiaohongshu_eva_path || '';

    return config;
  }

  /**
   * 激活或关闭配置
   * @param
   * @returns
   */
  public async activeConfig({
    active,
    appId,
    instanceId,
  }: {
    active: boolean;
    appId: string | undefined;
    instanceId: string | undefined;
  }) {
    let config = null;
    if (instanceId) {
      config = await Config.findOne({
        where: { instance_id: instanceId },
      });

      if (!config) {
        config = await Config.create({
          platform_id: appId,
          instance_id: instanceId,
        });
      }
    }

    if (!config && appId) {
      config = await Config.findOne({
        where: { platform_id: appId },
      });

      if (!config) {
        config = await Config.create({
          platform_id: appId,
        });
      }
    }

    if (!config) {
      config = await Config.findOne({
        where: { global: true },
      });
    }

    // 更新配置
    if (config) {
      await config.update({ active });
    }
  }

  /**
   * 取得自定义插件
   * @param
   * @returns
   */
  public async getAllCustomPlugins(): Promise<Plugin[]> {
    // 倒序排列
    const plugins = await Plugin.findAll({
      where: { source: 'custom' },
      order: [['id', 'DESC']],
    });
    return plugins;
  }

  /**
   * 取得插件配置
   * @param pluginId
   * @returns
   */
  public async getPluginConfig(pluginId: number): Promise<Plugin | null> {
    const plugin = await Plugin.findByPk(pluginId);
    return plugin;
  }

  /**
   * 新增自定义插件
   * @param
   * @returns
   */
  public async createCustomPlugin({
    source,
    author,
    description,
    icon,
    tags,
    title,
    code,
    variables,
  }: {
    source?: string;
    author?: string;
    description?: string;
    icon?: string;
    tags?: string;
    title: string;
    code: string;
    variables: Variable[];
  }) {
    const plugin = await Plugin.create({
      source: source || 'custom',
      author,
      description,
      icon,
      tags,
      type: 'plugin',
      title,
      code,
      variables: variables || [],
      version: VERSION,
    });

    return plugin;
  }

  /**
   * 删除自定义插件
   * @param
   * @returns
   */
  public async deleteCustomPlugin(pluginId: number) {
    const plugin = await Plugin.findByPk(pluginId);
    if (plugin) {
      await plugin.destroy();
    }
  }

  /**
   * 更新自定义插件
   * @param
   * @returns
   */
  public async updateCustomPlugin({
    pluginId,
    code,
    description,
    icon,
    tags,
    title,
    variables,
  }: {
    pluginId: number;
    code: string;
    description: string;
    icon: string;
    tags: string;
    title: string;
    variables: Variable[];
  }) {
    const plugin = await Plugin.findByPk(pluginId);
    if (plugin) {
      await plugin.update({
        code,
        description,
        icon,
        tags,
        title,
        variables,
      });
    }
  }

  /**
   * 检查配置是否激活
   * @param
   * @returns
   */
  public async checkConfigActive({
    appId,
    instanceId,
  }: {
    appId: string | undefined;
    instanceId: string | undefined;
  }): Promise<boolean> {
    let where: any = {};
    if (instanceId) {
      where = { instance_id: instanceId };
    }

    if (appId) {
      where.platform_id = appId;
    }

    if (!instanceId && !appId) {
      where.global = true;
    }

    try {
      const config = await Config.findOne({
        where,
      });
      if (config) {
        return config.active || false;
      }
    } catch (error) {
      console.error(error);
    }

    return false;
  }

  /**
   * 取得指定类型的配置
   * @param appId
   * @param instanceId
   * @param type
   * @returns
   */
  public async getConfigByType<
    T extends
      | GenericConfig
      | LLMConfig
      | AccountConfig
      | PluginConfig
      | DriverConfig,
  >({
    appId,
    instanceId,
    type,
  }: {
    appId: string | undefined;
    instanceId: string | undefined;
    type: 'generic' | 'llm' | 'plugin' | 'driver' | 'account';
  }): Promise<T> {
    const config = await this.findConfig(appId, instanceId);

    if (type === 'generic') {
      return {
        appId: config?.platform_id || '',
        instanceId: config?.instance_id || '',
        extractPhone: config?.extract_phone || false,
        extractProduct: config?.extract_product || false,
        chromePath: config?.chrome_path || '',
        xiaohongshuEvaPath: config?.xiaohongshu_eva_path || '',
        savePath: config?.save_path || '',
        replySpeed: config?.reply_speed || 0,
        replyRandomSpeed: config?.reply_random_speed || 0,
        contextCount: config?.context_count || 0,
        waitHumansTime: config?.wait_humans_time || 0,
        defaultReply: config?.default_reply || '',
        truncateWordCount: config?.truncate_word_count || 0,
        truncateWordKey: config?.truncate_word_key || '',
        jinritemaiDefaultReplyMatch:
          config?.jinritemai_default_reply_match || '',
        hasTransferReply: config?.has_transfer_reply || false,
        defaultTransferReply: config?.default_transfer_reply || '',
        transferReplyMatch: config?.transfer_reply_match || '',
        autoFollow: config?.auto_follow || true,
        hasUseChatId: config?.has_use_chatid || false,
        realtime: config?.realtime !== false,
        shopName: config?.shop_name || '本店',
        serviceName: config?.service_name || '小客服',
      } as T;
    }

    if (type === 'llm') {
      return {
        appId: config?.platform_id || '',
        instanceId: config?.instance_id || '',
        baseUrl: config?.base_url || 'https://api.deepseek.com',
        key: config?.key || '',
        llmType: config?.llm_type || 'deepseek',
        model: config?.model || 'deepseek-flash',
        aiUseMode: config?.ai_use_mode || 'normal',
        cozeBotId: config?.coze_bot_id || '',
        cozeBotKey: config?.coze_bot_key || '',
        lazyUseAppId: config?.lazy_use_app_id || '',
        lazyUseOpenId: config?.lazy_use_open_id || '',
        lazyToken: config?.lazy_token || '',
      } as T;
    }

    if (type === 'plugin') {
      return {
        appId: config?.platform_id || '',
        instanceId: config?.instance_id || '',
        usePlugin: config?.use_plugin || false,
        pluginId: config?.plugin_id || 0,
      } as T;
    }

    if (type === 'driver') {
      return {
        hasPaused: config?.has_paused || false,
        hasKeywordMatch: config?.has_keyword_match || false,
        hasUseGoodsAppend: config?.has_use_goods_append || true,
        hasUseGpt: config?.has_use_gpt || false,
        hasMouseClose: config?.has_mouse_close || false,
        hasEscClose: config?.has_esc_close || false,
        hasOpenOcr: config?.has_open_ocr || false,
        hasTransfer: config?.has_transfer || false,
        hasReplace: config?.has_replace || false,
        hasExtractQtCode: config?.has_extract_qt_code || false,
      } as T;
    }

    return {
      activationCode: config?.activation_code || '',
    } as T;
  }

  /**
   * 更新配置
   * @param
   */
  public async updateConfigByType({
    appId,
    instanceId,
    type,
    cfg,
  }: {
    appId: string | undefined;
    instanceId: string | undefined;
    type: string;
    cfg:
      | GenericConfig
      | LLMConfig
      | AccountConfig
      | PluginConfig
      | DriverConfig;
  }) {
    let dbConfig = await this.findConfig(appId, instanceId);
    if (!dbConfig) {
      return;
    }

    if (type === 'generic') {
      const config = cfg as GenericConfig;
      await dbConfig.update({
        extract_phone: config.extractPhone,
        extract_product: config.extractProduct,
        save_path: config.savePath,
        chrome_path: config.chromePath,
        xiaohongshu_eva_path: config.xiaohongshuEvaPath,
        reply_speed: config.replySpeed,
        reply_random_speed: config.replyRandomSpeed,
        context_count: config.contextCount,
        wait_humans_time: config.waitHumansTime,
        default_reply: config.defaultReply,
        truncate_word_count: config.truncateWordCount,
        truncate_word_key: config.truncateWordKey,
        jinritemai_default_reply_match: config.jinritemaiDefaultReplyMatch,
        has_transfer_reply: config.hasTransferReply,
        default_transfer_reply: config.defaultTransferReply,
        transfer_reply_match: config.transferReplyMatch,
        auto_follow: config.autoFollow,
        has_use_chatid: config.hasUseChatId,
        realtime: config.realtime,
        shop_name: config.shopName,
        service_name: config.serviceName,
      });
    } else if (type === 'llm') {
      const config = cfg as LLMConfig;
      await dbConfig.update({
        base_url: config.baseUrl,
        key: config.key,
        llm_type: config.llmType,
        model: config.model,
        ai_use_mode: config.aiUseMode,
        coze_base_url: config.cozeBotKey,
        coze_bot_id: config.cozeBotId,
        coze_bot_key: config.cozeBotKey,
        lazy_use_app_id: config.lazyUseAppId,
        lazy_use_open_id: config.lazyUseOpenId,
        lazy_token: config.lazyToken,
      });
    } else if (type === 'plugin') {
      let pluginId = null;
      const config = cfg as PluginConfig;
      if (dbConfig.use_plugin) {
        pluginId = config.pluginId;
      }

      await dbConfig.update({
        use_plugin: config.usePlugin,
        plugin_id: pluginId,
      });
    } else if (type === 'driver') {
      // TODO: 目前只有全局配置，后续再实现实例配置
      const config = cfg as DriverConfig;
      dbConfig = await Config.findOne({
        where: { global: true },
      });
      if (!dbConfig) {
        throw new Error('Driver config not found');
      }
      await dbConfig.update({
        has_paused: config.hasPaused,
        has_keyword_match: config.hasKeywordMatch,
        has_use_goods_append: config.hasUseGoodsAppend,
        has_use_gpt: config.hasUseGpt,
        has_mouse_close: config.hasMouseClose,
        has_esc_close: config.hasEscClose,
        has_open_ocr: config.hasOpenOcr,
        has_extract_qt_code: config.hasExtractQtCode,
        has_transfer: config.hasTransfer,
        has_replace: config.hasReplace,
      });
    } else {
      const config = cfg as AccountConfig;
      await dbConfig.update({
        activation_code: config.activationCode,
      });
    }
  }

  /**
   * 更新配置
   * @param
   */
  public async moveMouseHandler(): Promise<boolean> {
    const dbConfig = await Config.findOne({
      where: { global: true },
    });

    if (!dbConfig) {
      return false;
    }

    // 检查是否开启了鼠标移动自动暂停功能
    if (dbConfig.has_mouse_close) {
      if (!dbConfig.has_paused) {
        await dbConfig.update({
          has_paused: true,
        });

        return true;
      }
    }

    return false;
  }

  public async pausedKeyDowHandler(): Promise<boolean> {
    const dbConfig = await Config.findOne({
      where: { global: true },
    });

    if (!dbConfig) {
      return false;
    }

    // 检查是否开启了 ESC 键自动暂停功能
    if (dbConfig.has_esc_close) {
      if (!dbConfig.has_paused) {
        await dbConfig.update({
          has_paused: true,
        });

        return true;
      }
    }

    return false;
  }

  /**
   * 查找配置
   * @param appId
   * @param instanceId
   * @returns
   */
  private async findConfig(
    appId: string | undefined,
    instanceId: string | undefined,
  ): Promise<Config | null> {
    let config = null;
    if (instanceId) {
      config = await Config.findOne({
        where: { instance_id: instanceId },
      });

      if (config && config.active) {
        return config;
      }
    }

    if (!config && appId) {
      config = await Config.findOne({
        where: { platform_id: appId },
      });

      if (config && config.active) {
        return config;
      }
    }

    if (!config) {
      config = await Config.findOne({
        where: { global: true },
      });
    }

    return config;
  }

  async loginLazy({ token }: { token: string }) {
    const dbConfig = await Config.findOne({
      where: { global: true },
    });

    if (!dbConfig) {
      return false;
    }

    await dbConfig.update({
      lazy_token: token,
    });

    return false;
  }

  async pauseDriver({ hasPaused }: { hasPaused: boolean }) {
    const dbConfig = await Config.findOne({
      where: { global: true },
    });

    if (!dbConfig) {
      return false;
    }

    await dbConfig.update({
      has_paused: hasPaused,
    });

    bus.emit('systeam:has_paused', undefined);
    return false;
  }
}

export async function getOpenApiList(appId: string, token: string) {
  const data = await axios.get<Response<AppOpenApi[]>>(
    'https://chat.lazaytools.top/api/support/openapi/list',
    {
      headers: {
        Token: token,
      },
      params: {
        appId,
      },
    },
  );

  if (data.data.code === 200) {
    return data.data.data;
  }

  throw new Error(data.data.message);
}
