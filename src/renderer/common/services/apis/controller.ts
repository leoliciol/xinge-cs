import axios from 'axios';
import {
  App,
  Instance,
  Keyword,
  ReplaceKeyword,
  TransferKeyword,
  LogBody,
  GenericConfig,
  LLMConfig,
  AccountConfig,
  PluginConfig,
  DriverConfig,
  Message,
  Session,
  Plugin,
  Variable,
  MessageModel,
  ThirdPluginItem,
} from './types';
import { GET, POST } from '../common/api/request';

export async function getPlatformList() {
  const data = await GET<{
    data: App[];
  }>('/api/v1/strategy/platform/all');
  return data;
}

export async function updatePlatform(ids: string[]) {
  await POST('/api/v1/base/platform', ids);
}

export async function getReplyList({
  page,
  pageSize,
  ptfId,
}: {
  page: number;
  pageSize: number;
  ptfId?: string;
}) {
  const data = await GET<{
    total: number;
    data: Keyword[];
  }>('/api/v1/reply/list', {
    page,
    page_size: pageSize,
    platform_id: ptfId,
  });
  return data;
}

export async function addReplyKeyword(keyword: Keyword) {
  await POST('/api/v1/reply/create', keyword);
}

export async function updateReplyKeyword(keyword: Keyword) {
  await POST('/api/v1/reply/update', keyword);
}

export async function deleteReplyKeyword(id: number) {
  await POST('/api/v1/reply/delete', { id });
}

export async function updateReplyExcel(data: { path: string }) {
  await POST('/api/v1/reply/excel', data);
}

export async function exportReplyExcel() {
  const data = await GET('/api/v1/reply/excel');
  return data;
}

export async function getTransferList({
  page,
  pageSize,
  appId,
}: {
  page: number;
  pageSize: number;
  appId?: string;
}) {
  const data = await GET<{
    total: number;
    data: TransferKeyword[];
  }>('/api/v1/transfer/list', {
    page,
    page_size: pageSize,
    app_id: appId,
  });
  return data;
}

export async function addTransferKeyword(keyword: TransferKeyword) {
  await POST('/api/v1/transfer/create', keyword);
}

export async function updateTransferKeyword(keyword: TransferKeyword) {
  await POST('/api/v1/transfer/update', keyword);
}

export async function deleteTransferKeyword(id: number) {
  await POST('/api/v1/transfer/delete', { id });
}

export async function updateTransferExcel(data: { path: string }) {
  await POST('/api/v1/transfer/excel', data);
}

export async function exportTransferExcel() {
  const data = await GET('/api/v1/transfer/excel');
  return data;
}

export async function getReplaceList({
  page,
  pageSize,
  appId,
}: {
  page: number;
  pageSize: number;
  appId?: string;
}) {
  const data = await GET<{
    total: number;
    data: ReplaceKeyword[];
  }>('/api/v1/replace/list', {
    page,
    page_size: pageSize,
    app_id: appId,
  });
  return data;
}

export async function addReplaceKeyword(keyword: ReplaceKeyword) {
  await POST('/api/v1/replace/create', keyword);
}

export async function updateReplaceKeyword(keyword: ReplaceKeyword) {
  await POST('/api/v1/replace/update', keyword);
}

export async function deleteReplaceKeyword(id: number) {
  await POST('/api/v1/replace/delete', { id });
}

export async function updateReplaceExcel(data: { path: string }) {
  await POST('/api/v1/replace/excel', data);
}

export async function exportReplaceExcel() {
  const data = await GET('/api/v1/replace/excel');
  return data;
}

export async function activeConfig({
  active,
  appId,
  instanceId,
}: {
  active: boolean;
  appId?: string;
  instanceId?: string;
}) {
  await POST('/api/v1/strategy/config/active', {
    active,
    appId,
    instanceId,
  });
}

export async function checkConfigActive({
  appId,
  instanceId,
}: {
  appId?: string;
  instanceId?: string;
}) {
  const data = await GET<{
    data: {
      active: boolean;
    };
  }>('/api/v1/strategy/config/active-list', {
    appId,
    instanceId,
  });
  return data;
}

export async function getConfig<
  T extends
    | GenericConfig
    | LLMConfig
    | AccountConfig
    | PluginConfig
    | DriverConfig,
>({
  type,
  appId,
  instanceId,
}: {
  type: string;
  appId?: string;
  instanceId?: string;
}): Promise<{ data: T }> {
  console.log('getConfig', type, appId, instanceId);

  const response = await GET<{ data: T }>('/api/v1/base/setting', {
    appId,
    instanceId,
    type,
  });
  return response;
}

export async function logoutLazy() {
  await POST('/api/v1/base/logout');
}

export async function loginLazy({
  token,
}: {
  token: string;
}): Promise<{ data: string }> {
  const response = await POST<{ data: string }>('/api/v1/base/login', {
    token,
  });
  return response;
}

export async function updateConfig({
  type,
  appId,
  instanceId,
  cfg,
}: {
  type: string;
  appId?: string;
  instanceId?: string;
  cfg: GenericConfig | LLMConfig | AccountConfig | PluginConfig | DriverConfig;
}) {
  await POST('/api/v1/base/setting', {
    appId,
    instanceId,
    type,
    cfg,
  });
}

export async function pauseDriver({ paused }: { paused: boolean }) {
  await POST('/api/v1/base/pause', {
    paused,
  });
}

export async function checkGptHealth(cfg: LLMConfig) {
  const resp = await POST<{
    status: boolean;
    message: string;
  }>(
    '/api/v1/base/gpt/health',
    {
      cfg,
    },
    {
      timeout: 5000,
    },
  );
  return resp;
}

export async function checkPluginAvailability({
  code,
  ctx,
  variables,
  messages,
  knowledgeId,
  hasKeywordMatch,
  hasUseGpt,
  hasOpenOcr,
  hasExtractQtCode,
  hasUseGoodsAppend,
  hasReplace,
}: {
  code: string;
  ctx: Record<string, string>;
  variables: Variable[];
  messages: Message[];
  hasKeywordMatch: boolean;
  hasUseGpt: boolean;
  hasReplace: boolean;
  hasOpenOcr: boolean;
  hasExtractQtCode: boolean;
  hasUseGoodsAppend: boolean;
  knowledgeId?: string;
}) {
  const resp = await POST<{
    status: boolean;
    message: string;
    error: string;
    consoleOutput: LogBody[];
  }>('/api/v1/plugin/check', {
    code,
    ctx,
    variables,
    messages,
    knowledgeId,
    hasKeywordMatch,
    hasUseGpt,
    hasOpenOcr,
    hasExtractQtCode,
    hasUseGoodsAppend,
    hasReplace,
  });
  return resp;
}

export async function getTasks() {
  const data = await GET<{
    data: Instance[];
  }>(`/api/v1/strategy/tasks`);
  return data;
}

export async function addTask(appId: string) {
  const data = await POST<{
    error?: string;
  }>(`/api/v1/strategy/task/add`, {
    appId,
  });
  return data;
}

export async function removeTask(taskId: string) {
  const data = await POST(`/api/v1/strategy/task/remove`, {
    taskId,
  });
  return data;
}

export async function pauseTask(
  appId: string | null,
  taskId: string | null,
  isPaused: boolean,
) {
  const data = await POST(`/api/v1/strategy/task/pause`, {
    appId,
    taskId,
    isPaused,
  });
  return data;
}

export async function getSessions({
  page,
  pageSize,
  keyword,
  platformId,
}: {
  page: number;
  pageSize: number;
  keyword?: string;
  platformId?: string;
}) {
  const data = await POST<{
    data: {
      count: number;
      rows: Session[];
    };
  }>('/api/v1/message/session', {
    page,
    pageSize,
    keyword,
    platformId,
  });
  return data;
}

export async function getMessages({ sessionId }: { sessionId: number }) {
  const data = await POST<{
    data: MessageModel[];
  }>('/api/v1/message/list', {
    sessionId,
  });
  return data;
}

export async function exportMessageExcel() {
  const data = await GET('/api/v1/message/excel');
  return data;
}

export async function getCustomPluginList() {
  const data = await GET<{
    data: Plugin[];
  }>('/api/v1/plugin/list');
  return data;
}

export async function getCustomPluginDetail(id: number) {
  const data = await GET<{
    data: Plugin;
  }>('/api/v1/plugin/detail', { id });
  return data;
}

export async function addCustomPlugin(plugin: Plugin) {
  const data = await POST<{
    data: Plugin;
  }>('/api/v1/plugin/create', plugin);
  return data;
}

export async function updateCustomPlugin(plugin: Plugin) {
  await POST('/api/v1/plugin/update', plugin);
}

export async function deleteCustomPlugin(id: number) {
  await POST('/api/v1/plugin/delete', { id });
}

export async function checkChromePath(chromePath: string) {
  const resp = await POST<{
    data: boolean;
  }>('/api/v1/base/chrome/check', { chromePath });
  return resp;
}

export async function getThirdPartyPluginList(): Promise<
  ThirdPluginItem[] | null
> {
  try {
    const data = await axios.get(
      'https://chat.lazaytools.top/api/system/plugins/list',
    );

    console.log('getThirdPartyPluginList', data);
    if (data.status === 200 && data.data.code === 200) {
      return data.data.data;
    }

    throw new Error(data.data.message);
  } catch (e) {
    console.error(e);
    return null;
  }
}

export async function getThirdPartyPluginDetail(id: string) {
  const data = await axios.get(
    `https://chat.lazaytools.top/api/system/plugins/details?id=${id}`,
  );

  console.log('getThirdPartyPluginDetail', data);
  if (data.status === 200 && data.data.code === 200) {
    return data.data.data;
  }

  throw new Error(data.data.message);
}

export async function addThirdPartyPlugin(plugin: Plugin, token: string) {
  const currentVersion = window.electron.ipcRenderer.get('get-version');
  const data = await axios.post(
    'https://chat.lazaytools.top/api/system/plugins/create',
    {
      ...plugin,
      version: currentVersion,
    },
    {
      headers: {
        token: `${token}`,
      },
    },
  );

  console.log('addThirdPartyPlugin', data);
  if (data.status === 200 && data.data.code === 200) {
    return data.data.data;
  }

  throw new Error(data.data.message);
}
