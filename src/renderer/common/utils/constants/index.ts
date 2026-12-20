export const PluginExtraLib = `
      type AppContext = {
        CTX_APP_NAME: string; // 当前应用名称
        CTX_APP_ID: string; // 当前应用 ID
        CTX_INSTANCE_ID: string; // 当前客服实例 ID
        CTX_USERNAME?: string; // 当前操作的用户名
        CTX_PLATFORM?: string; // 当前所在平台
        CTX_HAS_NEW_MESSAGE?: boolean; // 是否有新消息
        CTX_HAS_GROUP_MESSAGE?: boolean; // 是否有群消息
        CTX_CURRENT_GOODS?: string; // 当前商品
        CTX_CURRENT_GOODS_ID?: string; // 当前商品 ID
        CTX_MEMBER_TAG?: string; // 会员标签
        CTX_FAN_TAG?: string; // 粉丝标签
        CTX_NEW_CUSTOMER_TAG?: string; // 新客标签
        CTX_ORDER_STATUS?: string; // 订单状态
        CTX_ORDER_ID?: string; // 订单 ID
        CTX_ORDER_AMOUNT?: string; // PDD 平台特有 [订单金额]
        CTX_GOODS_SPEC?: string; // PDD 平台特有 [商品规格]
        CTX_LOGISTICS_STATUS?: string; // 物流状态
        CTX_STORE_NAME?: string; // 店铺名称
      };

      type RoleType = 'SELF' | 'OTHER' | 'SYSTEM';

      type MessageType = 'TEXT' | 'IMAGE' | 'VIDEO' | 'FILE' | 'NO_REPLY';

      type Message = {
        sender: string; // 发送者
        content: string; // 消息内容
        role: RoleType; // 发送者角色
        type: MessageType; // 消息类型
      };

      type Reply = {
        content: string; // 回复内容
        type: MessageType; // 回复类型
      };
      `;

export const LLMTypeList = [
  {
    key: 'openai',
    name: 'OpenAI',
  },
  {
    key: 'ernie',
    name: '文心大模型',
  },
  {
    key: 'gemini',
    name: 'Google Gemini',
  },
  {
    key: 'hunyuan',
    name: '腾讯混元',
  },
  {
    key: 'minimax',
    name: 'MiniMax',
  },
  {
    key: 'qwen',
    name: '通义千问',
  },
  {
    key: 'spark',
    name: 'Spark',
  },
  {
    key: 'vyro',
    name: 'Vyro AI',
  },
  {
    key: 'dify',
    name: 'Dify AI',
  },
  {
    key: 'fastgpt',
    name: 'FastGPT',
  },
];

export const ModelList = [
  {
    key: 'gpt-4',
    name: 'OpenAI GPT-4',
  },
  {
    key: 'gpt-3.5-turbo',
    name: 'OpenAI GPT-3.5 Turbo',
  },
  {
    key: 'claude-3',
    name: 'Anthropic Claude 3',
  },
  {
    key: 'gemini-1.5-pro',
    name: 'Google Gemini 1.5 Pro',
  },
  {
    key: 'bard',
    name: 'Google Bard',
  },
  {
    key: 'vicuna-1.3',
    name: 'Vicuna 1.3',
  },
  {
    key: 'palm-2',
    name: 'Google PaLM 2',
  },
  {
    key: 'llama-2',
    name: 'Meta LLaMA 2',
  },
  {
    key: 'dolly',
    name: 'Databricks Dolly',
  },
  {
    key: 'open-assistant',
    name: 'Open Assistant',
  },
  {
    key: 'mixtral-8x7b',
    name: 'Mistral Mixtral-8x7B',
  },
  {
    key: 'falcon-180b',
    name: 'Falcon 180B',
  },
  {
    key: 'wenxin-3.0',
    name: 'Baidu Wenxin 3.0 (Ernie)',
  },
  {
    key: 'm6',
    name: 'Alibaba M6',
  },
  {
    key: 'pangubot',
    name: 'Tencent PanguBot',
  },
  {
    key: 'huaweilinxi',
    name: 'Huawei Linxi AI',
  },
  {
    key: 'ziya-1.0',
    name: 'Ziya 1.0 (Zhipu AI)',
  },
  {
    key: 'imagebind',
    name: 'Meta ImageBind',
  },
  {
    key: 'gen-2',
    name: 'Runway Gen-2',
  },
];

// 固定会传递的上下文参数
export const CTX_APP_NAME = 'CTX_APP_NAME';
export const CTX_APP_ID = 'CTX_APP_ID';
export const CTX_INSTANCE_ID = 'CTX_INSTANCE_ID';

export const CTX_USERNAME = 'CTX_USERNAME'; // 当前操作的用户名
export const CTX_PLATFORM = 'CTX_PLATFORM'; // 当前所在平台
export const CTX_HAS_NEW_MESSAGE = 'CTX_HAS_NEW_MESSAGE'; // 是否有新消息
export const CTX_HAS_GROUP_MESSAGE = 'CTX_HAS_GROUP_MESSAGE'; // 是否有群消息

// 电商平台
export const CTX_CURRENT_GOODS = 'CTX_CURRENT_GOODS'; // 当前商品
export const CTX_CURRENT_GOODS_ID = 'CTX_CURRENT_GOODS_ID'; // 当前商品 ID
export const CTX_MEMBER_TAG = 'CTX_MEMBER_TAG'; // 会员标签
export const CTX_FAN_TAG = 'CTX_FAN_TAG'; // 粉丝标签
export const CTX_NEW_CUSTOMER_TAG = 'CTX_NEW_CUSTOMER_TAG'; // 新客标签

export const CTX_ORDER_STATUS = 'CTX_ORDER_STATUS'; // 订单状态
export const CTX_ORDER_ID = 'CTX_ORDER_ID'; // 订单 ID
export const CTX_ORDER_AMOUNT = 'CTX_ORDER_AMOUNT'; // PDD 平台特有 [订单金额]
export const CTX_GOODS_SPEC = 'CTX_GOODS_SPEC'; // PDD 平台特有 [商品规格]
export const CTX_LOGISTICS_STATUS = 'CTX_LOGISTICS_STATUS'; // 物流状态
export const CTX_STORE_NAME = 'CTX_STORE_NAME'; // 店铺名称

export const ContextKeys = [
  CTX_APP_NAME,
  CTX_APP_ID,
  CTX_INSTANCE_ID,
  CTX_USERNAME,
  CTX_PLATFORM,
  CTX_HAS_NEW_MESSAGE,
  CTX_HAS_GROUP_MESSAGE,
  CTX_CURRENT_GOODS,
  CTX_CURRENT_GOODS_ID,
  CTX_MEMBER_TAG,
  CTX_FAN_TAG,
  CTX_NEW_CUSTOMER_TAG,
  CTX_ORDER_STATUS,
  CTX_ORDER_ID,
  CTX_ORDER_AMOUNT,
  CTX_GOODS_SPEC,
  CTX_STORE_NAME,
  CTX_LOGISTICS_STATUS,
];

export const ContextKeyMap: { [key: string]: string } = {
  CTX_APP_NAME: '应用名称',
  CTX_APP_ID: '应用ID',
  CTX_INSTANCE_ID: '实例ID',
  CTX_USERNAME: '用户名',
  CTX_PLATFORM: '平台',
  CTX_HAS_NEW_MESSAGE: '是否有新消息',
  CTX_HAS_GROUP_MESSAGE: '是否有群消息',
  CTX_CURRENT_GOODS: '当前商品',
  CTX_CURRENT_GOODS_ID: '当前商品ID',
  CTX_MEMBER_TAG: '会员标签',
  CTX_FAN_TAG: '粉丝标签',
  CTX_NEW_CUSTOMER_TAG: '新客标签',
  CTX_ORDER_STATUS: '订单状态',
  CTX_ORDER_ID: '订单ID',
  CTX_ORDER_AMOUNT: '订单金额',
  CTX_GOODS_SPEC: '商品规格',
  CTX_STORE_NAME: '店铺名称',
  CTX_LOGISTICS_STATUS: '物流状态',
};

export const MockCtx = new Map<string, string>([
  [CTX_APP_NAME, 'mock'],
  [CTX_APP_ID, 'mock_app_id'],
  [CTX_INSTANCE_ID, 'mock_instance_id'],
]);

export const MockMessages = [
  {
    sender: 'SELF用户',
    content: '这是一条测试消息',
    role: 'SELF',
    type: 'TEXT',
  },
  {
    sender: 'SYSTEM通知',
    content: '这是一条系统消息',
    role: 'SYSTEM',
    type: 'TEXT',
  },
  {
    sender: 'OTHER用户',
    content: '这是一条测试消息',
    role: 'OTHER',
    type: 'TEXT',
  },
];

export const AppHelpInfo = `## 首页说明
首先是首页的这个应用列表，左边的是各个支持的应用，右边是对应应用启动的实例，即启动的应用窗口，点击右边的加号即可启动对应的应用。

![](https://image.quicktoolset.top/img202407032135079.png)

然后下面的这块是操作区，可以快速的控制应用。

* 暂停软件：当点击后，软件会暂停运行，不会响应任何操作。
* 关键词匹配：关闭后，软件不会再匹配你配置的那些关键词。
* GPT 回复：关闭后，软件不会再使用 AI 模型回复你的消息。
* 关键词转人工：关闭后，软件将关闭关键词匹配转人工的功能。
* 关键词替换：关闭后，软件将关闭回复的关键词替换的功能。
* 按 ESC 键自动暂停：开启后，按 ESC 键会自动暂停软件。

![](https://image.quicktoolset.top/img202407032138740.png)

日志展示区，这个区域会显示软件的运行日志。

![](https://image.quicktoolset.top/img202408262013970.png)

有时候，我们可以通过日志来查看软件的运行情况，比如是否有报错，是否有异常等。

## 侧边的按钮

![](https://image.quicktoolset.top/img202408262014983.png)

* 首页：客服工具主要使用的区域，可以在这里启动应用、查看日志等。
* 插件区域：可以在这里配置各种插件使用。
* 知识库：这里可以选择在网页上配置的各种应用的知识库。
* 历史记录：点开后会展示当前的对话记录。
* 关键词：点开后会开启关键词配置界面。
* 设置：应用的相关配置

## 设置页面说明
首先是这个设置页面，这个页面是软件的全局设置，可以设置一些全局的配置。

![](https://image.quicktoolset.top/img202407032342193.png)

这个设置页面它分成以下几个部分：
* 通用设置：这里可以设置一些通用的配置，比如默认回复、等待回复时间、上下文消息数等。
* AI 配置：这里可以设置 AI 服务商，目前支持的 AI 服务商有：OpenAI、文心大模型、Gemini、腾讯混元、通义千问、Dify AI 以及 FastGPT。
* 全局插件设置：这里可以设置全局插件，比如设置测试用例等。
* 关于页：这里是关于软件的一些信息，你也可以在这里手动点击检查更新。

这里的设置都是全局的，即对所有应用生效。但是如果你在应用的设置中设置了某个配置，那么应用的配置会覆盖全局配置。

![](https://image.quicktoolset.top/img202408262017899.png)

这里之所以需要分级设置是因为，有时候我们可能需要对某个应用进行特殊的设置，比如对某个应用的回复时间进行特殊设置等。或者某几个平台使用的回复知识库不一样，那么我们可以在应用级别进行设置。

默认的设置级别是：

* **实例级别** > **应用级别** > **全局级别**。

当点击这个设置并激活后，将会覆盖上一级的设置。

![](https://image.quicktoolset.top/img202407032347825.png)
`;
