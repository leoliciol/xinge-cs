# 信鸽（XinGe）

抖店 AI 客服桌面应用。基于 Electron + React + TypeScript，接入 DeepSeek 大模型，并内置 Obsidian 风格的 Wiki 知识库。

## 主要功能

- 多平台应用接入，已适配抖店 / 飞鸽（jinritemai）
- 大模型实时回复，可配置 API Key / 模型 / base_url
- Wiki 知识库：Markdown 文档录入 → 自动编译 → 知识条目「启用 / 删除」管理
- 应用列表、实例列表、运行日志、自动回复开关

## 技术栈

Electron 26 / React 18 / TypeScript / Chakra UI / Sequelize + SQLite / socket.io / DeepSeek（OpenAI 兼容接口）

## 本地开发

```bash
npm install
npm start
```

国内网络已通过 `.npmrc` 固化国内镜像（npmmirror），无需额外配置。

## 打包 Windows 安装包

```bash
npm run package:win
```

产物在 `release/` 目录。安装包（.exe）作为 GitHub Release 附件单独发布，不纳入本仓库。

## 许可证

AGPL-3.0
