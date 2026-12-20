// 获取全局变量的值
export const GET_GLOBAL_VARIABLE_SNIPPET = `const globalVar = $varName;`;

// 使用上下文取得配置
export const GET_CONTEXT_CONFIG_SNIPPET = `const config = await cc.get(ctx);`;

// 使用信鸽的逻辑回复
export const LAZY_REPLY_SNIPPET = `const reply = await rp.getReply(cfg, ctx, messages);`;

// 取得消息数组的最后一条消息
export const GET_LAST_MESSAGE_SNIPPET = `const lastMessage = messages[messages.length - 1];`;

// 匹配消息类型
export const MATCH_MESSAGE_TYPE_SNIPPET = `switch (lastMessage.type) {
  case 'TEXT':
    // 处理文本消息
    break;
  case 'IMAGE':
    // 处理图片消息
    break;
  case 'VIDEO':
    // 处理视频消息
    break;
  case 'FILE':
    // 处理文件消息
    break;
  default:
    // 无法处理的消息类型
}`;

// 判断消息是否包含关键词
export const MESSAGE_CONTAINS_KEYWORD_SNIPPET = `const keyword = '关键词';
if (lastMessage.content.includes(keyword)) {
  // 包含关键词的处理逻辑
}`;

// 简单的问候语片段
export const GREETING_SNIPPET = `const greeting = "你好!很高兴为您服务。";
return { content: greeting, type: 'TEXT' };`;

// 获取当前时间片段
export const TIME_SNIPPET = `const now = new Date();
const currentTime = now.toLocaleTimeString();
return { content: \`当前时间是: \${currentTime}\`, type: 'TEXT' };`;

// 随机数生成片段
export const RANDOM_NUMBER_SNIPPET = `const randomNumber = Math.floor(Math.random() * 100) + 1;
return { content: \`生成的随机数是: \${randomNumber}\`, type: 'TEXT' };`;

// 字符串反转片段
export const REVERSE_STRING_SNIPPET = `const originalString = "Hello, World!";
const reversedString = originalString.split('').reverse().join('');
return { content: \`反转后的字符串是: \${reversedString}\`, type: 'TEXT' };`;

// 简单计算片段
export const CALCULATION_SNIPPET = `const num1 = 10;
const num2 = 5;
const sum = num1 + num2;
return { content: \`\${num1} + \${num2} = \${sum}\`, type: 'TEXT' };`;

// 使用 axios 发送 GET 请求 (async/await)
export const AXIOS_GET_SNIPPET = `const axios = require('axios');
const url = 'https://api.example.com/data';
async function fetchData() {
  try {
    const response = await axios.get(url);
    return { content: JSON.stringify(response.data), type: 'TEXT' };
  } catch (error) {
    console.error('Error:', error);
    return { content: '获取数据失败', type: 'TEXT' };
  }
}
return await fetchData();`;

// 使用 axios 发送 POST 请求 (async/await)
export const AXIOS_POST_SNIPPET = `const axios = require('axios');
const url = 'https://api.example.com/post';
const data = { key: 'value' };
async function postData() {
  try {
    const response = await axios.post(url, data);
    return { content: JSON.stringify(response.data), type: 'TEXT' };
  } catch (error) {
    console.error('Error:', error);
    return { content: '发送数据失败', type: 'TEXT' };
  }
}
return await postData();`;

// 使用正则表达式匹配电话号码
export const PHONE_REGEX_SNIPPET = `const message = '我的电话号码是 13812345678';
const phoneRegex = /1[3-9]\\d{9}/;
const match = message.match(phoneRegex);
if (match) {
  return { content: \`检测到电话号码: \${match[0]}\`, type: 'TEXT' };
} else {
  return { content: '未检测到电话号码', type: 'TEXT' };
}`;

// 使用正则表达式匹配邮箱地址
export const EMAIL_REGEX_SNIPPET = `const message = '我的邮箱是 example@example.com';
const emailRegex = /[\\w.-]+@[\\w.-]+\\.\\w+/;
const match = message.match(emailRegex);
if (match) {
  return { content: \`检测到邮箱地址: \${match[0]}\`, type: 'TEXT' };
} else {
  return { content: '未检测到邮箱地址', type: 'TEXT' };
}`;

// 从上下文获取用户名
export const GET_USERNAME_SNIPPET = `const username = ctx.get('CTX_USERNAME');
if (username) {
  return { content: \`你好, \${username}!\`, type: 'TEXT' };
} else {
  return { content: '你好,陌生人!', type: 'TEXT' };
}`;

// 从上下文获取用户最后一次购买的商品
export const GET_LAST_PURCHASE_SNIPPET = `const lastPurchase = ctx.get('CTX_LAST_PURCHASE');
if (lastPurchase) {
  return { content: \`您上次购买的商品是: \${lastPurchase}\`, type: 'TEXT' };
} else {
  return { content: '您还没有购买过商品', type: 'TEXT' };
}`;

// 使用正则表达式匹配日期
export const DATE_REGEX_SNIPPET = `const message = '预约日期是 2023-06-15';
const dateRegex = /\\d{4}-\\d{2}-\\d{2}/;
const match = message.match(dateRegex);
if (match) {
  return { content: \`检测到日期: \${match[0]}\`, type: 'TEXT' };
} else {
  return { content: '未检测到日期', type: 'TEXT' };
}`;

// 读取本地文件内容
export const READ_FILE_SNIPPET = `const fs = require('fs');
const filePath = 'example.txt';
try {
  const fileContent = fs.readFileSync(filePath, 'utf8');
  return { content: fileContent, type: 'TEXT' };
}
catch (error) {
  console.error('Error:', error);
  return { content: '读取文件失败', type: 'TEXT' };
}`;

// 写入内容到本地文件
export const WRITE_FILE_SNIPPET = `const fs = require('fs');
const filePath = 'example.txt';
const content = 'Hello, World!';
try {
  fs.writeFileSync(filePath, content);
  return { content: '写入文件成功', type: 'TEXT' };
}
catch (error) {
  console.error('Error:', error);
  return { content: '写入文件失败', type: 'TEXT' };
}`;

// 删除本地文件
export const DELETE_FILE_SNIPPET = `const fs = require('fs');
const filePath = 'example.txt';
try {
  fs.unlinkSync(filePath);
  return { content: '删除文件成功', type: 'TEXT' };
}
catch (error) {
  console.error('Error:', error);
  return { content: '删除文件失败', type: 'TEXT' };
}`;

// 创建目录
export const CREATE_DIRECTORY_SNIPPET = `const fs = require('fs');
const dirPath = 'example';
try {
  fs.mkdirSync(dirPath);
  return { content: '创建目录成功', type: 'TEXT' };
}
catch (error) {
  console.error('Error:', error);
  return { content: '创建目录失败', type: 'TEXT' };
}`;

// 获取系统信息
export const GET_SYSTEM_INFO_SNIPPET = `const os = require('os');
const systemInfo = {
  platform: os.platform(),
  arch: os.arch(),
  cpus: os.cpus(),
  totalMemory: os.totalmem(),
  freeMemory: os.freemem(),
};
return { content: JSON.stringify(systemInfo, null, 2), type: 'TEXT' };`;

// 使用 crypto 生成随机字符串
export const RANDOM_STRING_SNIPPET = `const crypto = require('crypto');
const randomString = crypto.randomBytes(16).toString('hex');
return { content: \`生成的随机字符串是: \${randomString}\`, type: 'TEXT' };`;

// 使用 crypto 生成哈希值
export const HASH_VALUE_SNIPPET = `const crypto = require('crypto');
const data = 'Hello, World!';
const hash = crypto.createHash('sha256').update(data).digest('hex');
return { content: \`生成的哈希值是: \${hash}\`, type: 'TEXT' };`;

// 使用 crypto 加密字符串
export const ENCRYPT_STRING_SNIPPET = `const crypto = require('crypto');
const algorithm = 'aes-256-cbc';
const key = crypto.randomBytes(32);
const iv = crypto.randomBytes(16);
const data = 'Hello, World!';
const cipher = crypto.createCipheriv(algorithm, key, iv);
let encrypted = cipher.update(data, 'utf8', 'hex');
encrypted += cipher.final('hex');
return { content: \`加密后的字符串是: \${encrypted}\`, type: 'TEXT' };`;

// 使用 url 模块解析 URL
export const PARSE_URL_SNIPPET = `const url = require('url');
const urlString = 'https://www.example.com/path?query=value';
const parsedUrl = url.parse(urlString, true);
return { content: JSON.stringify(parsedUrl, null, 2), type: 'TEXT' };`;

// 使用 path 模块解析路径
export const PARSE_PATH_SNIPPET = `const path = require('path');
const filePath = '/path/to/file.txt';
const parsedPath = path.parse(filePath);
return { content: JSON.stringify(parsedPath, null, 2), type: 'TEXT' };`;
