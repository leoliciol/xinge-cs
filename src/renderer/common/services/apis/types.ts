export interface App {
  id: string;
  name: string;
  avatar?: string;
  desc?: string;
  type?: string;
  impl?: boolean;
  env?: string;
  help?: string;
  [key: string]: any;
}

export interface Instance {
  task_id: string;
  app_id: string;
  created_at: string;
  trigger_count?: number;
  is_paused: boolean;
  avatar?: string;
  [key: string]: any;
}

export interface Keyword {
  id?: number;
  keyword?: string;
  reply?: string;
  platform_id?: string;
  [key: string]: any;
}

export interface ReplaceKeyword {
  id?: number;
  keyword?: string;
  replace?: string;
  [key: string]: any;
}

export interface TransferKeyword {
  id?: number;
  keyword?: string;
  [key: string]: any;
}

export interface LogBody {
  level?: string;
  content?: string;
  [key: string]: any;
}

export interface LogObj {
  time: string;
  level: string;
  content: string;
  instance?: { app_id?: string; avatar?: string; [key: string]: any };
  [key: string]: any;
}

export interface GenericConfig {
  realtime?: boolean;
  shopName?: string;
  serviceName?: string;
  replySpeed?: number;
  replyRandomSpeed?: number;
  contextCount?: number;
  defaultReply?: string;
  chromePath?: string;
  [key: string]: any;
}

export interface LLMConfig {
  appId?: string;
  instanceId?: string;
  baseUrl?: string;
  key?: string;
  llmType?: string;
  model?: string;
  aiUseMode?: string;
  cozeBotId?: string;
  cozeBotKey?: string;
  lazyUseAppId?: string;
  lazyUseOpenId?: string;
  lazyToken?: string;
  active?: boolean;
  [key: string]: any;
}

export interface AccountConfig {
  [key: string]: any;
}

export interface PluginConfig {
  [key: string]: any;
}

export interface DriverConfig {
  hasPaused?: boolean;
  hasKeywordMatch?: boolean;
  hasUseGpt?: boolean;
  hasTransfer?: boolean;
  hasReplace?: boolean;
  jinritemaiDefaultReplyMatch?: string;
  [key: string]: any;
}

export interface Message {
  sender?: string;
  role?: string;
  content?: string;
  type?: string;
  [key: string]: any;
}

export interface Session {
  id?: number;
  [key: string]: any;
}

export interface Plugin {
  id?: number;
  name?: string;
  [key: string]: any;
}

export interface Variable {
  name?: string;
  value?: string;
  [key: string]: any;
}

export interface MessageModel {
  id?: number;
  role?: string;
  content?: string;
  [key: string]: any;
}

export interface ThirdPluginItem {
  id?: string;
  name?: string;
  [key: string]: any;
}
