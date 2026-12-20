import express from 'express';
import asyncHandler from 'express-async-handler';
import { ConfigService } from '../services/configService';
import { PluginService } from '../services/pluginService';
import container from './Container';

const router = express.Router();

router.get(
  '/list',
  asyncHandler(async (req, res) => {
    const configService = container.get<ConfigService>('ConfigService');
    const plugins = await configService.getAllCustomPlugins();
    const results = plugins.map((plugin) => {
      return {
        id: plugin.id,
        code: plugin.code,
        title: plugin.title,
        description: plugin.description,
        icon: plugin.icon,
        source: plugin.source,
        author: plugin.author,
        type: plugin.type,
        variables: plugin.variables || [],
        tags: JSON.parse(plugin.tags || '[]'),
      };
    });
    res.json({
      success: true,
      data: results,
    });
  }),
);

router.get(
  '/detail',
  asyncHandler(async (req, res) => {
    const { id } = req.query;
    const configService = container.get<ConfigService>('ConfigService');
    const plugin = await configService.getPluginConfig(Number(id));
    if (!plugin) {
      res.json({
        success: false,
        data: null,
      });
      return;
    }

    const tags = JSON.parse(plugin.tags || '[]');
    res.json({
      success: true,
      data: {
        id: plugin.id,
        code: plugin.code,
        title: plugin.title,
        description: plugin.description,
        icon: plugin.icon,
        source: plugin.source,
        author: plugin.author,
        type: plugin.type,
        variables: plugin.variables || [],
        tags,
      },
    });
  }),
);

router.post(
  '/create',
  asyncHandler(async (req, res) => {
    const configService = container.get<ConfigService>('ConfigService');
    const { code, source, author, description, icon, tags, title, variables } =
      req.body;
    const plugin = await configService.createCustomPlugin({
      code,
      source,
      author,
      description,
      icon,
      tags: JSON.stringify(tags),
      title,
      variables,
    });
    if (!plugin) {
      res.json({
        success: false,
        data: null,
      });
      return;
    }

    res.json({
      success: true,
      data: {
        id: plugin.id,
        code: plugin.code,
        title: plugin.title,
        description: plugin.description,
        icon: plugin.icon,
        source: plugin.source,
        author: plugin.author,
        type: plugin.type,
        variables: plugin.variables,
        tags,
      },
    });
  }),
);

router.post(
  '/update',
  asyncHandler(async (req, res) => {
    const { id, code, description, icon, tags, title, variables } = req.body;
    const configService = container.get<ConfigService>('ConfigService');
    await configService.updateCustomPlugin({
      pluginId: id,
      code,
      description,
      icon,
      tags: JSON.stringify(tags),
      title,
      variables,
    });
    res.json({ success: true });
  }),
);

router.post(
  '/delete',
  asyncHandler(async (req, res) => {
    const { id } = req.body;
    const configService = container.get<ConfigService>('ConfigService');
    await configService.deleteCustomPlugin(id);
    res.json({ success: true });
  }),
);

router.post(
  '/check',
  asyncHandler(async (req, res) => {
    try {
      const {
        code,
        messages,
        ctx,
        variables,
        knowledgeId,
        hasKeywordMatch,
        hasUseGpt,
        hasReplace,
        hasOpenOcr,
        hasUseGoodsAppend,
        hasExtractQtCode,
      } = req.body;
      const ctxMap = new Map<string, string>(Object.entries(ctx));
      const pluginService = container.get<PluginService>('PluginService');
      const resp = await pluginService.checkPlugin({
        code,
        mockCtx: ctxMap,
        variables,
        mockMessages: messages,
        knowledgeId,
        hasKeywordMatch,
        hasUseGpt,
        hasReplace,
        hasOpenOcr,
        hasUseGoodsAppend,
        hasExtractQtCode,
      });
      res.json(resp);
    } catch (error) {
      res.json({
        success: false,
        error: error instanceof Error ? error.message : String(error),
        message: error instanceof Error ? error.message : String(error),
        consoleOutput: [],
      });
    }
  }),
);

export default router;
