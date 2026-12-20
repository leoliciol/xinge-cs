export const NORMAL_PLUGIN = `const cc = require('config_srv');
const rp = require('reply_srv');

/**
 * 插件主函数
 * @param {AppContext} ctx - 上下文信息
 * @param {Message[]} messages - 消息数组
 * @returns {Reply} 插件执行结果
 */
async function main(ctx, messages) {
  const cfg = await cc.get(ctx);
  return await rp.getReply(cfg, ctx, messages);
}`;

// 多平台适配AI助手
export const MULTI_PLATFORM_PLUGIN = `const cc = require('config_srv');
const rp = require('reply_srv');

/**
 * 插件主函数
 * @param {AppContext} ctx - 上下文信息
 * @param {Message[]} messages - 消息数组
 * @returns {Reply} 插件执行结果
 */
async function main(ctx, messages) {
  const cfg = await cc.get(ctx);
  const platform = ctx.get('CTX_PLATFORM');
  const lastMessage = messages[messages.length - 1];

  let reply;

  switch (platform) {
    case 'win_wechat':
      reply = handleWeChatMessage(lastMessage);
      break;
    case 'win_qianniu':
      reply = handleTaobaoMessage(ctx, lastMessage);
      break;
    default:
      reply = await rp.getReply(cfg, ctx, messages);
  }

  return reply;
}

function handleWeChatMessage(message) {
  if (message.type === 'IMAGE') {
    return { content: '我收到了你的图片,但我还不能处理图片信息。', type: 'TEXT' };
  }
  return { content: '这是来自WeChat的消息回复。', type: 'TEXT' };
}

function handleTaobaoMessage(ctx, message) {
  const goodsName = ctx.get('CTX_CURRENT_GOODS');
  if (goodsName) {
    return { content: \`我看到你正在浏览\${goodsName},需要我为你介绍一下吗？\`, type: 'TEXT' };
  }
  return { content: '这是来自淘宝的消息回复。', type: 'TEXT' };
}`;

// 订单状态查询助手
export const ORDER_STATUS_PLUGIN = `const cc = require('config_srv');
const rp = require('reply_srv');

/**
 * 插件主函数
 * @param {AppContext} ctx - 上下文信息
 * @param {Message[]} messages - 消息数组
 * @returns {Reply} 插件执行结果
 */
async function main(ctx, messages) {
  const cfg = await cc.get(ctx);
  const lastMessage = messages[messages.length - 1];

  if (lastMessage.content.includes('订单状态')) {
    return handleOrderStatus(ctx);
  }

  return rp.getReply(cfg, ctx, messages);
}

function handleOrderStatus(ctx) {
  const orderId = ctx.get('CTX_ORDER_ID');
  const orderStatus = ctx.get('CTX_ORDER_STATUS');
  const logisticsStatus = ctx.get('CTX_LOGISTICS_STATUS');

  if (!orderId) {
    return { content: '抱歉,我没有找到您的订单信息。', type: 'TEXT' };
  }

  let reply = \`订单号: \${orderId}\\n状态: \${orderStatus}\\n\`;
  if (logisticsStatus) {
    reply += \`物流状态: \${logisticsStatus}\`;
  }

  return { content: reply, type: 'TEXT' };
}`;

// 会员等级感知AI
export const MEMBER_LEVEL_PLUGIN = `const cc = require('config_srv');
const rp = require('reply_srv');

/**
 * 插件主函数
 * @param {AppContext} ctx - 上下文信息
 * @param {Message[]} messages - 消息数组
 * @returns {Reply} 插件执行结果
 */
async function main(ctx, messages) {
  const cfg = await cc.get(ctx);
  const memberTag = ctx.get('CTX_MEMBER_TAG');
  const fanTag = ctx.get('CTX_FAN_TAG');
  const newCustomerTag = ctx.get('CTX_NEW_CUSTOMER_TAG');

  let greeting = '';

  if (newCustomerTag) {
    greeting = '欢迎新朋友！很高兴认识你。';
  } else if (memberTag) {
    greeting = \`尊敬的\${memberTag}会员,欢迎回来！\`;
  } else if (fanTag) {
    greeting = \`亲爱的\${fanTag}粉丝,很高兴再次见到你！\`;
  }

  if (greeting) {
    return { content: greeting, type: 'TEXT' };
  }

  return rp.getReply(cfg, ctx, messages);
}`;

// 群聊和私聊区分处理
export const GROUP_CHAT_PLUGIN = `const cc = require('config_srv');
const rp = require('reply_srv');

/**
 * 插件主函数
 * @param {AppContext} ctx - 上下文信息
 * @param {Message[]} messages - 消息数组
 * @returns {Reply} 插件执行结果
 */
async function main(ctx, messages) {
  const cfg = await cc.get(ctx);
  const isGroupChat = ctx.get('CTX_HAS_GROUP_MESSAGE');
  const lastMessage = messages[messages.length - 1];

  if (isGroupChat) {
    return handleGroupMessage(lastMessage);
  } else {
    return handlePrivateMessage(cfg, ctx, messages);
  }
}

function handleGroupMessage(message) {
  if (message.content.includes('@bot')) {
    return { content: '我在群里被提到了,有什么可以帮助大家的吗？', type: 'TEXT' };
  }
  return { content: '无', type: 'NO_REPLY' };
}

async function handlePrivateMessage(cfg, ctx, messages) {
  return rp.getReply(cfg, ctx, messages);
}`;

// 多媒体消息处理AI
export const MEDIA_MESSAGE_PLUGIN = `const cc = require('config_srv');
const rp = require('reply_srv');

/**
 * 插件主函数
 * @param {AppContext} ctx - 上下文信息
 * @param {Message[]} messages - 消息数组
 * @returns {Reply} 插件执行结果
 */
async function main(ctx, messages) {
  const cfg = await cc.get(ctx);
  const lastMessage = messages[messages.length - 1];

  switch (lastMessage.type) {
    case 'TEXT':
      return rp.getReply(cfg, ctx, messages);
    case 'IMAGE':
      return handleImageMessage();
    case 'VIDEO':
      return handleVideoMessage();
    case 'FILE':
      return handleFileMessage();
    default:
      return { content: '抱歉,我无法处理这种类型的消息。', type: 'TEXT' };
  }
}

function handleImageMessage() {
  return { content: '我看到了你发送的图片,但我还不能分析图片内容。', type: 'TEXT' };
}

function handleVideoMessage() {
  return { content: '你发送了一个视频,但我还不能观看视频。', type: 'TEXT' };
}

function handleFileMessage() {
  return { content: '我收到了你的文件,但我不能打开或读取文件内容。', type: 'TEXT' };
}`;

// 天气查询
export const WEATHER_PLUGIN = `const cc = require('config_srv');
const rp = require('reply_srv');
const axios = require('axios');

/**
 * 插件主函数
 * @param {AppContext} ctx - 上下文信息
 * @param {Message[]} messages - 消息数组
 * @returns {Reply} 插件执行结果
 */
async function main(ctx, messages) {
  const cfg = await cc.get(ctx);
  const lastMessage = messages[messages.length - 1];

  if (lastMessage.content.includes('天气')) {
    return await getWeather(lastMessage.content);
  }

  return rp.getReply(cfg, ctx, messages);
}

async function getWeather(message) {
  const city = message.replace('天气', '').trim();
  try {
    const response = await axios.get(\`http://api.weatherapi.com/v1/current.json?key=YOUR_API_KEY&q=\${city}&aqi=no\`);
    const weatherData = response.data;
    return {
      content: \`\${city}的天气:
温度: \${weatherData.current.temp_c}°C
湿度: \${weatherData.current.humidity}%
天气状况: \${weatherData.current.condition.text}\`,
      type: 'TEXT'
    };
  } catch (error) {
    console.error(error);
    return { content: '抱歉,获取天气信息失败。', type: 'TEXT' };
  }
}`;

// 汇率查询插件
export const EXCHANGE_RATE_PLUGIN = `const cc = require('config_srv');
const rp = require('reply_srv');
const axios = require('axios');

/**
 * 插件主函数
 * @param {AppContext} ctx - 上下文信息
 * @param {Message[]} messages - 消息数组
 * @returns {Reply} 插件执行结果
 */
async function main(ctx, messages) {
  const cfg = await cc.get(ctx);
  const lastMessage = messages[messages.length - 1];

  if (lastMessage.content.includes('汇率')) {
    return await getExchangeRate(lastMessage.content);
  }

  return rp.getReply(cfg, ctx, messages);
}

async function getExchangeRate(message) {
  const currencies = message.replace('汇率', '').trim().split(' ');
  if (currencies.length !== 2) {
    return { content: '请输入正确的格式,例如: "汇率 USD CNY"', type: 'TEXT' };
  }

  try {
    const response = await axios.get(\`https://api.exchangerate-api.com/v4/latest/\${currencies[0]}\`);
    const rate = response.data.rates[currencies[1]];
    return {
      content: \`1 \${currencies[0]} = \${rate} \${currencies[1]}\`,
      type: 'TEXT'
    };
  } catch (error) {
    console.error(error);
    return { content: '抱歉,获取汇率信息失败。', type: 'TEXT' };
  }
}
`;

// 新闻头条查询
export const NEWS_PLUGIN = `const cc = require('config_srv');
const rp = require('reply_srv');
const axios = require('axios');

/**
 * 插件主函数
 * @param {AppContext} ctx - 上下文信息
 * @param {Message[]} messages - 消息数组
 * @returns {Reply} 插件执行结果
 */
async function main(ctx, messages) {
  const cfg = await cc.get(ctx);
  const lastMessage = messages[messages.length - 1];

  if (lastMessage.content.includes('新闻')) {
    return await getNewsHeadlines();
  }

  return rp.getReply(cfg, ctx, messages);
}

async function getNewsHeadlines() {
  try {
    const response = await axios.get('https://newsapi.org/v2/top-headlines?country=cn&apiKey=YOUR_API_KEY');
    const newsArticles = response.data.articles.slice(0, 5);
    let newsContent = '今日头条新闻:\\n\\n';
    newsArticles.forEach((article, index) => {
      newsContent += \`\${index + 1}. \${article.title}\\n\`;
    });
    return { content: newsContent, type: 'TEXT' };
  } catch (error) {
    console.error(error);
    return { content: '抱歉,获取新闻信息失败。', type: 'TEXT' };
  }
}
`;
