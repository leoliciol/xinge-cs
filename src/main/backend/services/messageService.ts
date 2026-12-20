import fs from 'fs/promises';
import { KeywordReplyController } from '../controllers/keywordReplyController';
import {
  MessageDTO,
  ReplyDTO,
  Context,
  MessageType,
  LLMConfig,
} from '../../types/index';
import { Config } from '../entities/config';

import {
  CTX_USERNAME,
  CTX_APP_ID,
  CTX_CURRENT_GOODS,
  CTX_CURRENT_GOODS_ID,
  CTX_MEMBER_TAG,
  CTX_FAN_TAG,
  CTX_NEW_CUSTOMER_TAG,
} from '../constants';
import {
  rangeMatch,
  specialTokenReplace,
  replaceKeyword,
} from '../../utils/strings';
import { OpenAI } from '../../gptproxy';
import { fetchCozeCompletions } from '../../gptproxy/coze/index';
import { fetchLazyAIResponse } from '../../gptproxy/lazytools';
import { fetchFastAIResponse } from '../../gptproxy/fastgpt';
import { fetchDifyCompletions } from '../../gptproxy/dify/index';
import { LoggerService } from './loggerService';
import { DispatchService } from './dispatchService';
import dns from 'dns';
import { buildPersonaPrompt, DEFAULT_FALLBACKS } from '../constants/persona';
import { wikiRuntime } from './wikiRuntime';

// Electron 26 的 Node 18.16 fetch 不做 IPv4/IPv6 回退，必须 IPv4 优先
try {
  dns.setDefaultResultOrder('ipv4first');
} catch (error) {
  // 忽略旧版本不支持
}

const LLM_TIMEOUT_MS = 15000;
const LLM_MAX_RETRY = 2;
const FALLBACK_REPLY = '稍等，我马上为您核对～';

class DeepSeekHttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = 'DeepSeekHttpError';
  }
}

function normalizeChatUrl(baseUrl: string): string {
  let base = (baseUrl || 'https://api.deepseek.com').trim();
  base = base.replace(/\/+$/, '');
  base = base.replace(/\/chat\/completions$/i, '');
  base = base.replace(/\/v1$/i, '');
  return `${base}/chat/completions`;
}

/**
 * DeepSeek 原生 fetch 客户端：显式 thinking:disabled、非流式、可控超时。
 */
class DeepSeekClient {
  constructor(private options: { apiKey: string; baseURL: string }) {}

  public chat = {
    completions: {
      create: (
        params: {
          model: string;
          messages: { role: string; content: string }[];
          stream?: boolean;
          max_tokens?: number;
        },
        requestOptions?: { signal?: AbortSignal },
      ) => this.createCompletion(params, requestOptions),
    },
  };

  private async createCompletion(
    params: {
      model: string;
      messages: { role: string; content: string }[];
      max_tokens?: number;
    },
    requestOptions?: { signal?: AbortSignal },
  ) {
    const response = await fetch(normalizeChatUrl(this.options.baseURL), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.options.apiKey}`,
      },
      body: JSON.stringify({
        model: params.model,
        messages: params.messages,
        stream: false,
        thinking: { type: 'disabled' },
        temperature: 0.6,
        max_tokens: params.max_tokens || 400,
      }),
      signal: requestOptions?.signal,
    });

    if (!response.ok) {
      const raw = await response.text();
      let message = raw;
      try {
        message = JSON.parse(raw)?.error?.message || raw;
      } catch (error) {
        // ignore
      }
      throw new DeepSeekHttpError(
        response.status,
        message || `HTTP ${response.status}`,
      );
    }

    return response.json();
  }
}

function maskError(error: unknown): string {
  let raw =
    error instanceof Error
      ? `${error.name}: ${error.message}`
      : String(error || '未知错误');
  const cause = (error as any)?.cause;
  if (cause) raw += ` (cause: ${cause.code || cause.message || cause})`;
  return raw
    .replace(/sk-[A-Za-z0-9_-]{6,}/g, 'sk-****')
    .replace(/\b1[3-9]\d{9}\b/g, '1**********')
    .replace(/\s+/g, ' ')
    .slice(0, 220);
}

export class MessageService {
  private llmClientMap: Map<
    string,
    | ErnieAI
    | GeminiAI
    | HunYuanAI
    | MinimaxAI
    | OpenAI
    | QWenAI
    | SparkAI
    | VYroAI
  >;

  constructor(
    private log: LoggerService,
    private dispatchService: DispatchService,
    private autoReplyController: KeywordReplyController,
  ) {
    this.log = log;
    this.autoReplyController = autoReplyController;
    this.dispatchService = dispatchService;

    this.llmClientMap = new Map();
  }

  /**
   * 获取默认回复
   * @param cfg
   * @param ctx
   * @param messages
   * @returns
   */
  public async getDefaultReply(cfg: Config): Promise<ReplyDTO> {
    let reply = {
      type: 'TEXT' as MessageType,
      content: cfg.default_reply || '当前消息有点多，我稍后再回复你',
    };

    const replyContent = await this.choseRandomReply(reply.content);
    reply = {
      type: reply.type as MessageType,
      content: replyContent,
    };

    return reply;
  }

  /**
   * 获取回复
   * @param cfg
   * @param ctx
   * @param messages
   * @returns
   */
  public async getReply(
    cfg: Config,
    ctx: Context,
    messages: MessageDTO[],
  ): Promise<ReplyDTO> {
    // 获取最后一条用户消息
    const lastUserMsg = messages
      .slice()
      .reverse()
      .find((msg) => msg.role === 'OTHER');

    // 如果没有用户消息，直接返回默认回复
    if (!lastUserMsg) {
      const defaultReply = await this.getDefaultReply(cfg);
      this.log.warn(`未找到用户消息，使用默认回复: ${defaultReply.content}`);
      return defaultReply;
    }

    // 检查是否需要转接
    if (
      cfg.has_transfer &&
      (await this.matchTransferKeyword(ctx, lastUserMsg))
    ) {
      this.log.info('需要转接');
      return {
        type: 'TRANSFER' as MessageType,
        content: cfg.default_transfer_reply,
      };
    }

    // Wiki 知识库：意图识别 → 注入当前规则/槽位 → 生成 → 动态校验
    const knowledgeQuestion = lastUserMsg.content || '';
    let wikiPrepared: any = null;
    if (lastUserMsg.type === 'TEXT' && cfg.key && cfg.model) {
      try {
        wikiPrepared = await wikiRuntime.prepare(cfg, knowledgeQuestion);
        this.log.info(
          `Wiki 准备: intent=${wikiPrepared.intent} rules=${wikiPrepared.rules?.length || 0} slots=${wikiPrepared.slots?.length || 0} docs=${wikiPrepared.docs?.length || 0}`,
        );
      } catch (error) {
        this.log.warn(`Wiki 意图/上下文准备失败，回落到原逻辑: ${maskError(error)}`);
      }
    }
    if (/投诉|差评|举报|12315|曝光|太差|垃圾/.test(knowledgeQuestion)) {
      this.log.info('检测到投诉/差评，安抚并转人工');
      return {
        type: 'TEXT' as MessageType,
        content: '非常抱歉给您带来不好的体验，我马上帮您转接人工处理～',
      };
    }
    if (wikiPrepared?.hasHard && cfg.has_use_gpt) {
      try {
        const result = await wikiRuntime.respond(
          wikiPrepared,
          async (kbContext, feedback) => {
            const llm = await this.getLLMResponse(
              cfg,
              ctx,
              messages,
              `${kbContext}${feedback ? `\n${feedback}` : ''}`,
              DEFAULT_FALLBACKS,
            );
            return llm?.content || '';
          },
          knowledgeQuestion,
        );
        this.log.info(
          `Wiki 硬约束回复: intent=${result.intent} guard=${result.directFallback ? 'direct_fallback' : 'pass'} attempts=${result.attempts} rules=${result.rules.length} slots=${result.slots.length}`,
        );
        this.log.success(`成功使用 AI 生成回复: ${result.reply}`);
        let hardReply: ReplyDTO = {
          type: 'TEXT' as MessageType,
          content: result.reply,
        };
        if (cfg.has_replace && hardReply.type === 'TEXT') {
          hardReply.content = await this.matchReplaceKeyword(ctx, hardReply.content);
        }
        return hardReply;
      } catch (error) {
        this.log.warn(`Wiki 硬约束生成失败，回落原逻辑: ${maskError(error)}`);
      }
    }

    // 保留最后几条消息
    if (cfg.context_count > 0) {
      // eslint-disable-next-line no-param-reassign
      messages = messages.slice(-cfg.context_count);
    }

    // 随机延迟（realtime=true 时跳过，保证实时）
    if (cfg.realtime === false) {
      const min = cfg.reply_speed || 0;
      const max = (cfg.reply_random_speed || 0) + min;
      if (max > 0) {
        const randomTime = min + Math.random() * (max - min);
        await new Promise((resolve) => setTimeout(resolve, randomTime * 1000));
      }
    }

    let reply: ReplyDTO | null = null;

    // 检查关键词匹配
    if (cfg.has_keyword_match && lastUserMsg.type === 'TEXT') {
      reply = await this.matchKeyword(ctx, lastUserMsg);
      if (reply) {
        this.log.success(`匹配到关键词: ${reply.content}`);
      } else {
        this.log.warn(`未匹配到关键词：${lastUserMsg.content}`);
      }
    }

    // 如果没有匹配到关键词，使用 GPT 生成回复
    if (!reply && cfg.has_use_gpt) {
      this.log.info('使用 AI 生成回复');
      try {
        if (wikiPrepared) {
          const result = await wikiRuntime.respond(
            wikiPrepared,
            async (kbContext, feedback) => {
              const llm = await this.getLLMResponse(
                cfg,
                ctx,
                messages,
                `${kbContext}${feedback ? `\n${feedback}` : ''}`,
                DEFAULT_FALLBACKS,
              );
              return llm?.content || '';
            },
            knowledgeQuestion,
          );
          reply = { type: 'TEXT' as MessageType, content: result.reply };
          this.log.info(
            `Wiki 回复: intent=${result.intent} guard=${result.directFallback ? 'direct_fallback' : 'pass'} attempts=${result.attempts} rules=${result.rules.length} slots=${result.slots.length} docs=${wikiPrepared.docs?.length || 0}`,
          );
        } else {
          reply = await this.getLLMResponse(
            cfg,
            ctx,
            messages,
            undefined,
            DEFAULT_FALLBACKS,
          );
        }
        if (reply) {
          this.log.success(`成功使用 AI 生成回复: ${reply.content}`);
        } else {
          this.log.warn(`AI 回复生成失败`);
        }
      } catch (error) {
        if (error instanceof Error) {
          if (
            error.message &&
            error.message.includes('Missing required API key')
          ) {
            this.log.error(
              `AI 回复生成失败: 未选择使用的知识库，请在首页选择一个知识库使用`,
            );
          }
        }

        this.log.error(`GPT 回复生成失败: ${error}`);
      }
    }

    // 如果未生成任何回复，使用兜底话术（随机变体，不允许会话卡死）
    if (!reply) {
      const fallbackContent =
        DEFAULT_FALLBACKS[
          Math.floor(Math.random() * DEFAULT_FALLBACKS.length)
        ] || FALLBACK_REPLY;
      reply = {
        type: 'TEXT' as MessageType,
        content: fallbackContent,
      };
      this.log.warn(`AI 未生成回复，使用兜底话术: ${reply.content}`);
    }

    // 替换关键词
    if (cfg.has_replace && reply.type === 'TEXT') {
      reply.content = await this.matchReplaceKeyword(ctx, reply.content);
    }

    return reply;
  }

  public async createTextReply(content: string) {
    return {
      type: 'TEXT',
      content,
    };
  }

  /**
   * 匹配需要替换的关键词
   * @param ctx
   * @param message
   * @returns
   */
  public async matchReplaceKeyword(
    ctx: Context,
    reply: string,
  ): Promise<string> {
    const appId = ctx.get(CTX_APP_ID);
    if (!appId) return reply;

    const replaceKeywords =
      await this.autoReplyController.getReplaceKeywords(appId);

    // 遍历所有的关键词对象，并替换匹配的关键词
    replaceKeywords.forEach((keywordObj) => {
      keywordObj.keyword.split('|').forEach((pattern) => {
        // eslint-disable-next-line no-param-reassign
        reply = replaceKeyword(
          pattern,
          reply,
          keywordObj.replace,
          keywordObj.fuzzy,
          keywordObj.has_regular,
        );
      });
    });

    return reply;
  }

  /**
   * 匹配关键词
   * @param ctx
   * @param message
   * @returns
   */
  public async matchTransferKeyword(
    ctx: Context,
    message: MessageDTO,
  ): Promise<boolean> {
    const appId = ctx.get(CTX_APP_ID);
    if (!appId) return false;

    const keywords = await this.autoReplyController.getTransferKeywords(appId);

    // 先找到匹配的关键词
    const foundKeywordObj = keywords.find((keywordObj) => {
      return keywordObj.keyword.split('|').some((pattern) => {
        return rangeMatch(
          pattern,
          message.content,
          keywordObj.fuzzy,
          keywordObj.has_regular,
        );
      });
    });

    if (foundKeywordObj) {
      return true;
    }

    return false;
  }

  /**
   * 匹配关键词
   * @param ctx
   * @param message
   * @returns
   */
  public async matchKeyword(
    ctx: Context,
    message: MessageDTO,
  ): Promise<ReplyDTO | null> {
    if (message.content === '') return null;
    if (message.type !== 'TEXT') return null;

    const appId = ctx.get(CTX_APP_ID);
    if (!appId) return null;

    const keywords = await this.autoReplyController.getKeywords(appId);

    // 先找到匹配的关键词
    const foundKeywordObj = keywords.find((keywordObj) => {
      return keywordObj.keyword.split('|').some((pattern) => {
        return rangeMatch(
          pattern,
          message.content,
          keywordObj.fuzzy,
          keywordObj.has_regular,
        );
      });
    });

    if (foundKeywordObj) {
      const chosenReply = await this.choseRandomReply(foundKeywordObj.reply);

      let msgType = 'TEXT';
      if (chosenReply.includes('[@]') && chosenReply.includes('[/@]')) {
        msgType = 'IMAGE';
        const fileStart = chosenReply.indexOf('[@]') + 3;
        const fileEnd = chosenReply.indexOf('[/@]');
        const filePath = chosenReply.substring(fileStart, fileEnd);
        return {
          type: msgType as MessageType,
          content: filePath,
        };
      }

      return {
        type: msgType as MessageType,
        content: chosenReply,
      };
    }

    return null;
  }

  public async choseRandomReply(reply: string) {
    const replies = reply.split('[or]');
    const chosenReply = specialTokenReplace(
      replies[Math.floor(Math.random() * replies.length)],
    );

    return chosenReply;
  }

  /**
   * 检查 LLM 是否可用
   */
  public async checkGptHealth(cfg: LLMConfig) {
    try {
      if (!cfg.baseUrl || !cfg.key) {
        throw new Error('Missing required API key or base URL');
      }

      if (cfg.llmType === 'deepseek') {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), LLM_TIMEOUT_MS);
        const startedAt = Date.now();
        try {
          const client = new DeepSeekClient({
            apiKey: cfg.key,
            baseURL: cfg.baseUrl,
          });
          const resp: any = await client.chat.completions.create(
            {
              model: cfg.model,
              messages: [{ role: 'user', content: '你好，请一句话确认连接正常。' }],
              stream: false,
              max_tokens: 32,
            },
            { signal: controller.signal },
          );
          const content = resp?.choices?.[0]?.message?.content?.trim() || '';
          return {
            status: Boolean(content),
            message: content || '接口返回为空',
            model: resp?.model || cfg.model,
            latencyMs: Date.now() - startedAt,
          };
        } catch (error) {
          return {
            status: false,
            message: maskError(error),
            model: cfg.model,
            latencyMs: Date.now() - startedAt,
          };
        } finally {
          clearTimeout(timer);
        }
      }

      if (cfg.llmType === 'dify') {
        const response = await fetchDifyCompletions(cfg.baseUrl, cfg.key, [
          {
            role: 'user',
            content: 'Hi',
          },
        ]);

        if (!response) {
          return {
            status: false,
            message: 'Dify 接口返回为空',
          };
        }

        return {
          status: true,
          message: response,
        };
      }

      if (cfg.llmType === 'fastgpt') {
        const response = await fetchFastAIResponse(cfg.baseUrl, cfg.key, {
          messages: [
            {
              role: 'user',
              content: 'Hi',
            },
          ],
          stream: false,
          variables: {},
        });

        if (!response) {
          return {
            status: false,
            message: 'FastGPT 接口返回为空',
          };
        }

        return {
          status: true,
          message: response.data.choices[0].message.content,
        };
      }
    } catch (error) {
      console.error(`Error in getDifyLLMResponse: ${error}`);
      return {
        status: false,
        message: error instanceof Error ? error.message : String(error),
      };
    }

    try {
      const llmClient = this.createLLMClient(cfg, cfg.llmType);
      // 尝试使用它回复 Hi 来检查是否可用
      if ('chat' in llmClient) {
        // @ts-ignore
        const response = await llmClient.chat.completions.create({
          model: cfg.model,
          messages: [
            {
              role: 'user',
              content: 'Hi',
            },
          ],
          stream: true,
        });

        const chunks = [];
        // eslint-disable-next-line no-restricted-syntax
        for await (const chunk of response) {
          chunks.push(chunk.choices[0]?.delta?.content || '');
        }

        return {
          status: true,
          message: chunks.join(''),
        };
      }
    } catch (error) {
      console.error(`Error in getLLMResponse: ${error}`);
      return {
        status: false,
        message: error instanceof Error ? error.message : String(error),
      };
    }

    return {
      status: false,
      message: '该模型的 LLM 不可用',
    };
  }

  /**
   * 获取 GPT 回复
   * @param cfg
   * @param ctx
   * @param messages
   * @returns
   */
  /**
   * Wiki 自测：同一运行时链路，不经过抖店发送
   */
  public async wikiSelfTest(cfg: any, question: string): Promise<any> {
    const prepared = await wikiRuntime.prepare(cfg, question);
    const emptyCtx: Context = new Map();
    const messages = [
      { sender: 'buyer', role: 'OTHER', content: question, type: 'TEXT' },
    ] as any;
    const generate = async (kbContext: string, feedback: string) => {
      const llm = await this.getLLMResponse(
        cfg as Config,
        emptyCtx,
        messages,
        `${kbContext}${feedback ? `\n${feedback}` : ''}`,
        DEFAULT_FALLBACKS,
      );
      return llm?.content || '';
    };
    const result = await wikiRuntime.respond(
      prepared,
      generate,
      question,
    );
    return {
      question,
      intent: result.intent,
      constraints: result.context,
      reply: result.reply,
      guardPassed: result.guardPassed,
      guardReason: result.guardReason,
      attempts: result.attempts,
      directFallback: result.directFallback,
      rules: result.rules,
      slots: result.slots,
      docs: prepared.docs,
    };
  }

  public async getLLMResponse(
    cfg: Config,
    ctx: Context,
    messages: MessageDTO[],
    kbContext?: string,
    fallbackPool?: string[],
  ): Promise<ReplyDTO | null> {
    // DeepSeek 固定走 OpenAI 兼容通道，不受历史 ai_use_mode 配置影响
    if (cfg.llm_type === 'deepseek') {
      return this.getNormalLLMResponse(
        cfg,
        ctx,
        messages,
        kbContext,
        fallbackPool,
      );
    }
    if (cfg.ai_use_mode === 'coze') {
      this.log.info('开始使用 Coze 生成回复');
      return this.getCozeLLMResponse(cfg, ctx, messages);
    }
    if (cfg.ai_use_mode === 'lazy') {
      this.log.info('开始使用懒人百宝箱生成回复');
      return this.getLazyLLMResponse(cfg, ctx, messages);
    }
    if (cfg.llm_type === 'dify') {
      this.log.info('开始使用 Dify 生成回复');
      return this.getDifyLLMResponse(cfg, ctx, messages);
    }
    if (cfg.llm_type === 'fastgpt') {
      this.log.info('开始使用 FastGPT 生成回复');
      return this.getFastGPTResponse(cfg, ctx, messages);
    }
    if (cfg.ai_use_mode === 'normal') {
      return this.getNormalLLMResponse(
        cfg,
        ctx,
        messages,
        kbContext,
        fallbackPool,
      );
    }

    return null;
  }

  private async getCozeLLMResponse(
    cfg: Config,
    ctx: Context,
    messages: MessageDTO[],
  ): Promise<ReplyDTO | null> {
    if (!cfg.coze_bot_key || !cfg.coze_bot_id) {
      throw new Error('Missing required API key or base URL');
    }

    try {
      const response = await fetchCozeCompletions(
        cfg.coze_bot_id,
        cfg.coze_bot_key,
        this.toCozeMessages(messages),
      );

      if (!response) {
        return null;
      }

      return {
        type: 'TEXT',
        content: response,
      };
    } catch (error) {
      console.error(`Error in getCozeLLMResponse: ${error}`);
      throw error;
    }
  }

  private async getLazyLLMResponse(
    cfg: Config,
    ctx: Context,
    messages: MessageDTO[],
  ): Promise<ReplyDTO | null> {
    if (!cfg.lazy_token) {
      throw new Error('您还没有登录到懒人百宝箱，请先登录');
    }

    if (!cfg.lazy_use_open_id) {
      throw new Error('请在首页中选择一个知识库使用');
    }

    let chatId;
    if (cfg.has_use_chatid) {
      chatId = this.getChatId(ctx);
    }

    const obj: { [key: string]: string } = {};
    ctx.forEach((value, key) => {
      obj[key] = value;
    });

    const transferMessages = await this.toLazyMessages(cfg, messages, chatId);
    // 在消息开头新增 system 消息
    if (cfg.has_use_goods_append) {
      let content = '';
      if (ctx.has(CTX_CURRENT_GOODS) && ctx.get(CTX_CURRENT_GOODS)) {
        content = `* 当前咨询的商品为：${ctx.get(CTX_CURRENT_GOODS)}\n`;
      }

      if (ctx.has(CTX_CURRENT_GOODS_ID) && ctx.get(CTX_CURRENT_GOODS_ID)) {
        content += `* 当前咨询的商品 ID 为：${ctx.get(CTX_CURRENT_GOODS_ID)}\n`;
      }

      if (content) {
        transferMessages.unshift({
          role: 'system',
          content: `当前的上下文信息：\n\n${content}`,
        });
      }
    }

    const req = {
      chatId,
      messages: transferMessages,
      stream: false,
      variables: obj,
    };

    console.log('请求的参数:', req);

    try {
      const resp = await fetchLazyAIResponse(cfg.lazy_use_open_id, req);

      const header = resp.headers;
      const { data } = resp;

      let replyType = 'TEXT';
      if (header['lazy-reply-type']) {
        replyType = header['lazy-reply-type'];
      }

      if (data.choices.length === 0) {
        throw new Error('懒人百宝箱接口未返回任何数据');
      }

      return {
        type: replyType as MessageType,
        content: data.choices[0].message.content,
      };
    } catch (error) {
      console.error(`Error in getLazyLLMResponse: ${error}`);
      throw error;
    }
  }

  private async getFastGPTResponse(
    cfg: Config,
    ctx: Context,
    messages: MessageDTO[],
  ): Promise<ReplyDTO | null> {
    let chatId;
    if (cfg.has_use_chatid) {
      chatId = this.getChatId(ctx);
    }

    // ctx 转成对象类型
    try {
      if (!cfg.base_url || !cfg.key) {
        throw new Error('Missing required API key or base URL');
      }

      const obj: { [key: string]: string } = {};
      ctx.forEach((value, key) => {
        obj[key] = value;
      });

      const req = {
        chatId,
        messages: await this.toLazyMessages(cfg, messages, chatId),
        stream: false,
        variables: obj,
      };

      console.log('请求的参数:', req);

      const resp = await fetchFastAIResponse(cfg.base_url, cfg.key, req);

      const header = resp.headers;
      const { data } = resp;

      let replyType = 'TEXT';
      if (header['lazy-reply-type']) {
        replyType = header['lazy-reply-type'];
      }

      if (data.choices.length === 0) {
        throw new Error('FastGPT 接口未返回任何数据');
      }

      return {
        type: replyType as MessageType,
        content: data.choices[0].message.content,
      };
    } catch (error) {
      console.error(`Error in getFastLLMResponse: ${error}`);
      throw error;
    }
  }

  private async getDifyLLMResponse(
    cfg: Config,
    ctx: Context,
    messages: MessageDTO[],
  ): Promise<ReplyDTO | null> {
    try {
      if (!cfg.base_url || !cfg.key) {
        throw new Error('Missing required API key or base URL');
      }

      const response = await fetchDifyCompletions(
        cfg.base_url,
        cfg.key,
        this.toCozeMessages(messages),
      );

      if (!response) {
        throw new Error('Dify 接口返回为空');
      }

      return {
        type: 'TEXT',
        content: response,
      };
    } catch (error) {
      console.error(`Error in getDifyLLMResponse: ${error}`);
      throw error;
    }
  }

  private async getNormalLLMResponse(
    cfg: Config,
    ctx: Context,
    messages: MessageDTO[],
    kbContext?: string,
    fallbackPool?: string[],
  ): Promise<ReplyDTO | null> {
    const llm_name = cfg.llm_type || 'deepseek';
    const llmMessages = this.toLLMMessages(
      ctx,
      messages,
      cfg,
      kbContext,
      fallbackPool,
    );
    if (llmMessages.length <= 1) {
      return null;
    }

    let lastError: unknown = null;

    for (let attempt = 0; attempt <= LLM_MAX_RETRY; attempt += 1) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), LLM_TIMEOUT_MS);

      try {
        // eslint-disable-next-line no-await-in-loop
        const llmClient = this.getClient(cfg, llm_name);
        // eslint-disable-next-line no-await-in-loop
        const response: any = await (llmClient as any).chat.completions.create(
          {
            model: cfg.model,
            messages: llmMessages,
            stream: false,
            max_tokens: 400,
          },
          { signal: controller.signal },
        );

        const content = response?.choices?.[0]?.message?.content?.trim() || '';
        if (content) {
          return { type: 'TEXT' as MessageType, content };
        }
        lastError = new Error('模型返回内容为空');
      } catch (error) {
        lastError = error;
        const status = (error as any)?.status;
        this.log.warn(
          `LLM 调用失败（第 ${attempt + 1} 次）: status=${status || '-'} ${maskError(error)}`,
        );

        // 401/402 不重试
        if (status === 401 || status === 402) {
          break;
        }
        // 仅网络错误 / 408 / 429 / 5xx 重试
        const retryable =
          status === undefined ||
          status === 408 ||
          status === 429 ||
          status >= 500;
        if (!retryable) {
          break;
        }
      } finally {
        clearTimeout(timer);
      }

      if (attempt < LLM_MAX_RETRY) {
        // eslint-disable-next-line no-await-in-loop
        await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** attempt));
      }
    }

    this.log.error(`LLM 最终失败: ${maskError(lastError)}`);
    return null;
  }

  private getChatId(ctx: Context) {
    const appId = ctx.get(CTX_APP_ID);
    if (
      appId &&
      (appId === 'douyin_mp' ||
        appId === 'bilibili' ||
        appId === 'douyin' ||
        appId === 'win_jinmai' ||
        appId === 'jinritemai' ||
        appId === 'pinduoduo' ||
        appId === 'win_qianniu' ||
        appId === 'win_wechat' ||
        appId === 'win_xiaohongshu_eva' ||
        appId === 'xiaohongshu_pro')
    ) {
      return ctx.get(CTX_USERNAME);
    }

    return undefined;
  }

  /**
   * 按配置指纹缓存客户端：改 key/model/base_url 后自动重建
   */
  private getClient(cfg: Config, llmName: string) {
    const fingerprint = `${llmName}|${cfg.model}|${cfg.base_url}|${(cfg.key || '').slice(-6)}`;
    const cached = this.llmClientMap.get(fingerprint);
    if (cached) return cached;

    const client = this.createLLMClient(cfg, llmName);
    if (this.llmClientMap.size >= 10) {
      const firstKey = this.llmClientMap.keys().next().value;
      if (firstKey) this.llmClientMap.delete(firstKey);
    }
    this.llmClientMap.set(fingerprint, client as any);
    return client;
  }

  /**
   * 创建 LLM 客户端
   * @param cfg
   * @param llmName
   * @returns
   */
  private createLLMClient(cfg: LLMConfig | Config, llmName: string) {
    let key;
    let baseUrl;

    if ('baseUrl' in cfg) {
      key = cfg.key;
      baseUrl = cfg.baseUrl;
    } else {
      key = cfg.key;
      baseUrl = cfg.base_url;
    }

    if (!baseUrl || !key) {
      throw new Error('Missing required API key or base URL');
    }

    if (llmName === 'deepseek') {
      return new DeepSeekClient({ apiKey: key, baseURL: baseUrl });
    }

    const options = {
      apiKey: key,
      baseURL: baseUrl,
      timeout: LLM_TIMEOUT_MS,
      maxRetries: 0,
    };

    // 本版本仅保留 OpenAI 兼容通道（DeepSeek 走原生 fetch 分支）
    return new OpenAI(options);
  }

  private toCozeMessages(messages: MessageDTO[], chatId?: string) {
    // 先过滤 system 消息
    let f_messages = messages.filter((msg) => msg.role !== 'SYSTEM');

    if (chatId) {
      // 如果存在 chatId，那只需返回最后连续的用户的消息（role 是 OTHER 的消息）
      let lastIndex = f_messages.length;
      for (let i = f_messages.length - 1; i >= 0; i--) {
        if (f_messages[i].role === 'OTHER') {
          lastIndex = i;
        } else {
          break;
        }
      }
      f_messages = f_messages.slice(lastIndex);
    }

    const msgs = f_messages.map((msg) => ({
      role: msg.role === 'SELF' ? 'assistant' : 'user',
      content: msg.content,
      content_type: 'text',
    }));

    return msgs;
  }

  private async toLazyMessages(
    cfg: Config,
    messages: MessageDTO[],
    chatId?: string,
  ) {
    // 过滤掉系统消息
    let filteredMessages = messages.filter((msg) => msg.role !== 'SYSTEM');

    if (chatId) {
      // 如果存在 chatId，则只返回最后连续的用户消息（role 为 OTHER 的消息）
      let lastUserMessageIndex = filteredMessages.length;
      for (let i = filteredMessages.length - 1; i >= 0; i--) {
        if (filteredMessages[i].role === 'OTHER') {
          lastUserMessageIndex = i;
        } else {
          break;
        }
      }

      filteredMessages = filteredMessages.slice(lastUserMessageIndex);
    }

    // 转换图片消息，如果是图片消息，这里使用 ocr 识别
    const results = [];
    for (const msg of filteredMessages) {
      if (msg.type === 'IMAGE') {
        try {
          if (cfg.has_extract_qt_code) {
            const imageContent = await this.dispatchService.qrCodeExtract(
              msg.content,
            );
            if (imageContent) {
              results.push({
                role: msg.role === 'SELF' ? 'assistant' : 'user',
                content: `二维码识别结果: ${imageContent}`,
              });
              this.log.info(`二维码识别结果: ${imageContent}`);
              continue;
            }
          }

          if (cfg.has_open_ocr) {
            const response = await this.dispatchService.ocrImage(msg.content);
            if (response) {
              results.push({
                role: msg.role === 'SELF' ? 'assistant' : 'user',
                content: response,
              });
              this.log.info(`图片识别结果: ${response}`);
              continue;
            }
          }
        } catch (error) {
          console.error(`Error in toLazyMessages: ${error}`);
        }
      }

      results.push({
        role: msg.role === 'SELF' ? 'assistant' : 'user',
        content: msg.content,
      });
    }

    const transformedMessages = results.map((msg) => ({
      role: msg.role === 'SELF' ? 'assistant' : 'user',
      content: msg.content,
    }));

    return transformedMessages;
  }

  private toLLMMessages(
    ctx: Context,
    messages: MessageDTO[],
    cfg: Config,
    kbContext?: string,
    fallbackPool?: string[],
  ) {
    // 人设作为第一条 system 消息注入（原实现会丢掉所有 SYSTEM）
    const persona = buildPersonaPrompt(ctx, cfg, kbContext, fallbackPool);

    const history = messages
      .filter((msg) => msg.role !== 'SYSTEM')
      .filter((msg) => (msg.content || '').trim().length > 0)
      .map((msg) => ({
        role: msg.role === 'SELF' ? 'assistant' : 'user',
        content: msg.content,
      }));

    return [{ role: 'system' as const, content: persona }, ...history];
  }

  /**
   * 提取消息中的信息
   * @param cfg
   * @param ctx
   * @param messages
   * @returns
   */
  public async extractMsgInfo(
    cfg: Config,
    ctx: Context,
    messages: MessageDTO[],
  ) {
    if (!cfg.extract_phone && !cfg.extract_product) return;
    if (cfg.save_path === '') return;

    console.log('开始提取用户消息中的数据....');

    const dataExtracted: { [key: string]: string } = {};
    const fileName = `${cfg.save_path}/${new Date().toISOString().split('T')[0]}.txt`;

    // 检查 save_path 是否存在
    try {
      await fs.access(cfg.save_path);
    } catch (error) {
      await fs.mkdir(cfg.save_path);
    }

    if (cfg.extract_phone) {
      const phoneNumbers = messages
        .map((msg) => msg.content.match(/\b1[3-9]\d{9}\b/g))
        .filter((pns) => pns)
        .flat();

      if (phoneNumbers.length)
        dataExtracted.phone_numbers = phoneNumbers.join(', ');
    }

    if (cfg.extract_product) {
      // 从 ctx 中获取商品信息
      const goods = ctx.get(CTX_CURRENT_GOODS);
      if (goods) {
        dataExtracted.goods = goods;
      }

      // 从 ctx 中获取商品 ID
      const goodsId = ctx.get(CTX_CURRENT_GOODS_ID);
      if (goodsId) {
        dataExtracted.goods_id = goodsId;
      }

      // 从 ctx 中获取会员标签
      const memberTag = ctx.get(CTX_MEMBER_TAG);
      if (memberTag) {
        dataExtracted.member_tag = memberTag;
      }

      // 从 ctx 中获取粉丝标签
      const fanTag = ctx.get(CTX_FAN_TAG);
      if (fanTag) {
        dataExtracted.fan_tag = fanTag;
      }

      // 从 ctx 中获取新客标签
      const newCustomerTag = ctx.get(CTX_NEW_CUSTOMER_TAG);
      if (newCustomerTag) {
        dataExtracted.new_customer_tag = newCustomerTag;
      }
    }

    await fs.appendFile(
      fileName,
      `${Object.entries(dataExtracted)
        .map(([key, value]) => `${key}: ${value}`)
        .join('\n')}\n`,
    );
  }
}
