import {
  NORMAL_PLUGIN,
  MULTI_PLATFORM_PLUGIN,
  ORDER_STATUS_PLUGIN,
  MEMBER_LEVEL_PLUGIN,
  GROUP_CHAT_PLUGIN,
  MEDIA_MESSAGE_PLUGIN,
  WEATHER_PLUGIN,
  EXCHANGE_RATE_PLUGIN,
  NEWS_PLUGIN,
} from './normal';
import {
  GET_GLOBAL_VARIABLE_SNIPPET,
  GET_CONTEXT_CONFIG_SNIPPET,
  LAZY_REPLY_SNIPPET,
  GET_LAST_MESSAGE_SNIPPET,
  MATCH_MESSAGE_TYPE_SNIPPET,
  MESSAGE_CONTAINS_KEYWORD_SNIPPET,
  GREETING_SNIPPET,
  TIME_SNIPPET,
  RANDOM_NUMBER_SNIPPET,
  REVERSE_STRING_SNIPPET,
  CALCULATION_SNIPPET,
  AXIOS_GET_SNIPPET,
  AXIOS_POST_SNIPPET,
  PHONE_REGEX_SNIPPET,
  EMAIL_REGEX_SNIPPET,
  GET_USERNAME_SNIPPET,
  GET_LAST_PURCHASE_SNIPPET,
  DATE_REGEX_SNIPPET,
  READ_FILE_SNIPPET,
  DELETE_FILE_SNIPPET,
  WRITE_FILE_SNIPPET,
  CREATE_DIRECTORY_SNIPPET,
  GET_SYSTEM_INFO_SNIPPET,
  RANDOM_STRING_SNIPPET,
  HASH_VALUE_SNIPPET,
  ENCRYPT_STRING_SNIPPET,
  PARSE_URL_SNIPPET,
  PARSE_PATH_SNIPPET,
} from './snippet';

// 转换为 JSON 格式
// https://www.lambdatest.com/free-online-tools/json-escape
export const SystemPluginList = [
  {
    id: '60f3b3b3b3b3b3b3b3b3b3b3',
    type: 'guide',
    title: '我有兴趣为信鸽\n贡献工具',
    description: '',
    tags: [],
    icon: '📘',
  },
  {
    id: 'x8f3b3b3b3b3b3b3b3b3b3',
    type: 'plugin',
    title: '基础对话插件',
    author: '系统插件',
    description:
      '默认的回复流程，会根据设置去选择使用关键词回复或者使用 GPT 回复。',
    tags: ['系统'],
    code: NORMAL_PLUGIN,
    icon: '⚙️',
  },
];

export const PluginTemplateList = [
  {
    name: '基础对话插件',
    code: NORMAL_PLUGIN,
  },
  {
    name: '多平台分类',
    code: MULTI_PLATFORM_PLUGIN,
  },
  {
    name: '订单状态查询',
    code: ORDER_STATUS_PLUGIN,
  },
  {
    name: '会员等级感知',
    code: MEMBER_LEVEL_PLUGIN,
  },
  {
    name: '群聊和私聊区分',
    code: GROUP_CHAT_PLUGIN,
  },
  {
    name: '多媒体消息处理',
    code: MEDIA_MESSAGE_PLUGIN,
  },
  {
    name: '天气查询',
    code: WEATHER_PLUGIN,
  },
  {
    name: '汇率查询',
    code: EXCHANGE_RATE_PLUGIN,
  },
  {
    name: '新闻查询',
    code: NEWS_PLUGIN,
  },
];

export const PluginSnippetList = [
  {
    name: '获取全局变量',
    code: GET_GLOBAL_VARIABLE_SNIPPET,
  },
  {
    name: '获取上下文配置',
    code: GET_CONTEXT_CONFIG_SNIPPET,
  },
  {
    name: '懒回复',
    code: LAZY_REPLY_SNIPPET,
  },
  {
    name: '获取最后一条消息',
    code: GET_LAST_MESSAGE_SNIPPET,
  },
  {
    name: '匹配消息类型',
    code: MATCH_MESSAGE_TYPE_SNIPPET,
  },
  {
    name: '消息包含关键词',
    code: MESSAGE_CONTAINS_KEYWORD_SNIPPET,
  },
  {
    name: '打招呼',
    code: GREETING_SNIPPET,
  },
  {
    name: '获取时间',
    code: TIME_SNIPPET,
  },
  {
    name: '随机数',
    code: RANDOM_NUMBER_SNIPPET,
  },
  {
    name: '字符串反转',
    code: REVERSE_STRING_SNIPPET,
  },
  {
    name: '计算',
    code: CALCULATION_SNIPPET,
  },
  {
    name: '网络 GET 请求',
    code: AXIOS_GET_SNIPPET,
  },
  {
    name: '网络 POST 请求',
    code: AXIOS_POST_SNIPPET,
  },
  {
    name: '手机号正则',
    code: PHONE_REGEX_SNIPPET,
  },
  {
    name: '邮箱正则',
    code: EMAIL_REGEX_SNIPPET,
  },
  {
    name: '获取用户名',
    code: GET_USERNAME_SNIPPET,
  },
  {
    name: '获取最后一次购买',
    code: GET_LAST_PURCHASE_SNIPPET,
  },
  {
    name: '日期正则',
    code: DATE_REGEX_SNIPPET,
  },
  {
    name: '读取文件',
    code: READ_FILE_SNIPPET,
  },
  {
    name: '写入文件',
    code: WRITE_FILE_SNIPPET,
  },
  {
    name: '删除文件',
    code: DELETE_FILE_SNIPPET,
  },
  {
    name: '创建目录',
    code: CREATE_DIRECTORY_SNIPPET,
  },
  {
    name: '获取系统信息',
    code: GET_SYSTEM_INFO_SNIPPET,
  },
  {
    name: '随机字符串',
    code: RANDOM_STRING_SNIPPET,
  },
  {
    name: '哈希值',
    code: HASH_VALUE_SNIPPET,
  },
  {
    name: '字符串加密',
    code: ENCRYPT_STRING_SNIPPET,
  },
  {
    name: '解析 URL',
    code: PARSE_URL_SNIPPET,
  },
  {
    name: '解析路径',
    code: PARSE_PATH_SNIPPET,
  },
];
