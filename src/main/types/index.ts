export enum PlatformTypeEnum {
  HOT = 'HOT',
  E_COMMERCE = 'E_COMMERCE',
  ME_MEDIA = 'ME_MEDIA',
  RECRUIT = 'RECRUIT',
  OTHER = 'OTHER',
  LAW = 'LAW',
}

export const PlatformTypeMap = {
  [PlatformTypeEnum.HOT]: '热门',
  [PlatformTypeEnum.E_COMMERCE]: '电商',
  [PlatformTypeEnum.RECRUIT]: '招聘',
  [PlatformTypeEnum.LAW]: '法律咨询',
  [PlatformTypeEnum.ME_MEDIA]: '自媒体',
  [PlatformTypeEnum.OTHER]: '其他',
};

export enum EnvironmentTypeEnum {
  DESKTOP = 'desktop',
  WEB = 'web',
}

export enum LifecycleStateEnum {
  START = 'start',
  INIT = 'init',
  RUN = 'run',
  DESTROY = 'destroy',
}

export enum RoleTypeEnum {
  SELF = 'SELF',
  OTHER = 'OTHER',
  SYSTEM = 'SYSTEM',
}

export enum MsgTypeEnum {
  TEXT = 'TEXT',
  IMAGE = 'IMAGE',
  VIDEO = 'VIDEO',
  FILE = 'FILE',
  TRANSFER = 'TRANSFER',
  NO_REPLY = 'NO_REPLY',
}

export interface StrategyInfo {
  id: string;
  type: PlatformTypeEnum;
  name: string;
  avatar: string;
  desc: string;
  impl?: boolean;
  env: EnvironmentTypeEnum;
  help?: string;
}

export interface MessageDTO {
  sender: string;
  content: string;
  role: RoleType; // assistant, user
  type: MessageType;
}

export enum StrategyServiceStatusEnum {
  RUNNING = 'RUNNING',
  STOPPED = 'STOPPED',
}

export type RoleType = 'SELF' | 'OTHER' | 'SYSTEM';
export type MessageType =
  | 'TEXT'
  | 'IMAGE'
  | 'VIDEO'
  | 'FILE'
  | 'NO_REPLY'
  | 'TRANSFER';

export type Context = Map<string, string>;

export interface ReplyDTO {
  content: string;
  type: MessageType;
}

export interface App {
  id: string;
  name: string;
  type?: string;
  avatar?: string;
  desc?: string;
  env?: string;
}

export interface GenericConfig {
  appId: string;
  instanceId: string;
  extractPhone: boolean;
  extractProduct: boolean;
  savePath: string;
  chromePath: string;
  xiaohongshuEvaPath: string;
  replySpeed: number;
  replyRandomSpeed: number;
  contextCount: number;
  waitHumansTime: number;
  defaultReply: string;
  truncateWordCount: number;
  truncateWordKey: string;
  jinritemaiDefaultReplyMatch: string;
  autoFollow: boolean;
  hasTransferReply: boolean; // 是否开启会话时的转接回复
  defaultTransferReply: string; // 默认转接回复
  transferReplyMatch: string; // 转接回复匹配
  hasUseChatId: boolean; // 是否使用 chatid
  realtime: boolean; // 实时回复
  shopName: string; // 人设店铺名
  serviceName: string; // 人设客服名
}

export interface LLMConfig {
  appId: string;
  instanceId: string;
  baseUrl: string;
  key: string;
  llmType: string;
  model: string;
  aiUseMode: string; // 机器人使用模式 lazy, coze, normal
  cozeBotId: string;
  cozeBotKey: string;
  lazyUseAppId: string;
  lazyUseOpenId: string;
  lazyToken: string;
}

export interface AccountConfig {
  activationCode: string;
}

export interface PluginConfig {
  appId: string;
  instanceId: string;
  usePlugin: boolean;
  pluginId: number;
}

export interface DriverConfig {
  hasPaused: boolean;
  hasKeywordMatch: boolean;
  hasUseGoodsAppend: boolean;
  hasUseGpt: boolean;
  hasMouseClose: boolean;
  hasEscClose: boolean;
  hasOpenOcr: boolean;
  hasExtractQtCode: boolean;
  hasTransfer: boolean;
  hasReplace: boolean;
}

export interface Variable {
  name: string;
  key: string;
  type: 'text' | 'dropdown' | 'checkbox';
  required: boolean;
  value: string;
  options?: string[];
}

export interface ILogger {
  log(msg: string, ...additionalParams: any[]): void;
  debug(msg: string, ...additionalParams: any[]): void;
  error(msg: string, ...additionalParams: any[]): void;
  info(msg: string, ...additionalParams: any[]): void;
  warn(msg: string, ...additionalParams: any[]): void;
  success(msg: string, ...additionalParams: any[]): void;
}

export interface LogData {
  time: string;
  content: string;
  instanceId?: LogInstance; // 允许添加 InstanceId
  [key: string]: any;
}

export interface LogBody {
  level: string;
  time: string;
  message: string;
}

// 定义 InstanceId 的类型
export interface LogInstance {
  id: string;
  app_id: string;
  [key: string]: any;
}

export type IGetReplyFunc = (
  ctx: Context,
  msgs: MessageDTO[],
) => Promise<ReplyDTO>;

export type IGetDefaultReplyFunc = (ctx: Context) => Promise<ReplyDTO>;

export type IActionFunc = (
  app_id: string,
  cfg: {
    [key: string]: string | number | boolean;
  },
) => Promise<void>;

export type IStopFunc = (app_id: string) => Promise<void>;

export type IGetGenericConfigFunc = (
  appId: string,
  instanceId: number,
) => Promise<GenericConfig>;
