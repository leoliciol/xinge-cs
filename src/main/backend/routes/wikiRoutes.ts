import express from 'express';
import asyncHandler from 'express-async-handler';
import container from './Container';
import { ConfigService } from '../services/configService';
import { MessageService } from '../services/messageService';
import { wikiService } from '../services/wikiService';
import { wikiCompiler } from '../services/wikiCompiler';
import { wikiStore } from '../services/wikiStore';

const router = express.Router();

async function getLlmCfg(): Promise<any> {
  const configService = container.get<ConfigService>('ConfigService');
  const raw: any = await configService.getConfigByType({ type: 'llm' });
  return {
    key: raw?.key,
    model: raw?.model,
    base_url: raw?.base_url || raw?.baseUrl || 'https://api.deepseek.com',
    llm_type: raw?.llm_type || raw?.llmType || 'deepseek',
  };
}

router.get(
  '/state',
  asyncHandler(async (req, res) => {
    const [tree, rules, slots, logs] = await Promise.all([
      Promise.resolve(wikiService.listTree()),
      wikiStore.listRules(),
      wikiStore.listSlots(),
      wikiStore.getRuntimeLogs(8),
    ]);
    res.json({
      success: true,
      data: { root: wikiService.getRoot(), tree, rules, slots, logs },
    });
  }),
);

router.get(
  '/doc',
  asyncHandler(async (req, res) => {
    const p = String(req.query.path || '');
    res.json({ success: true, data: { path: p, content: wikiService.readDoc(p) } });
  }),
);

router.post(
  '/doc/save',
  asyncHandler(async (req, res) => {
    const saved = wikiService.saveDoc(
      String(req.body?.path || '未命名.md'),
      String(req.body?.content ?? ''),
    );
    res.json({ success: true, data: { path: saved } });
  }),
);

router.post(
  '/doc/delete',
  asyncHandler(async (req, res) => {
    wikiService.deleteDoc(String(req.body?.path || ''));
    res.json({ success: true });
  }),
);

router.post(
  '/doc/rename',
  asyncHandler(async (req, res) => {
    const saved = wikiService.renameDoc(
      String(req.body?.oldPath || ''),
      String(req.body?.newPath || ''),
    );
    res.json({ success: true, data: { path: saved } });
  }),
);

router.post(
  '/folder/create',
  asyncHandler(async (req, res) => {
    wikiService.createFolder(String(req.body?.path || ''));
    res.json({ success: true });
  }),
);

router.post(
  '/compile',
  asyncHandler(async (req, res) => {
    const cfg = await getLlmCfg();
    if (!cfg.key) {
      res.status(400).json({ success: false, message: '未配置 API Key' });
      return;
    }
    const result = await wikiCompiler.compile(cfg, req.body?.sourceDoc);
    res.json({ success: true, data: result });
  }),
);

router.get(
  '/pending',
  asyncHandler(async (req, res) => {
    const data = await wikiCompiler.getPending();
    res.json({ success: true, data });
  }),
);

router.post(
  '/enable',
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    if (body.type !== 'rule' && body.type !== 'fact') {
      res.status(400).json({ success: false, message: 'type 必须是 rule 或 fact' });
      return;
    }
    if (!body.id && !body.item) {
      res.status(400).json({ success: false, message: '缺少 id 或 item' });
      return;
    }
    try {
      const data = await wikiCompiler.enableItem(body);
      res.json({ success: true, data });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }),
);

router.post(
  '/delete',
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    if (body.type !== 'rule' && body.type !== 'fact') {
      res.status(400).json({ success: false, message: 'type 必须是 rule 或 fact' });
      return;
    }
    if (!body.id && !body.item) {
      res.status(400).json({ success: false, message: '缺少 id 或 item' });
      return;
    }
    const data = await wikiCompiler.deleteItem(body);
    res.json({ success: true, data });
  }),
);

router.get(
  '/logs',
  asyncHandler(async (req, res) => {
    const logs = await wikiStore.getRuntimeLogs(Number(req.query.limit) || 50);
    res.json({ success: true, data: logs });
  }),
);

router.post(
  '/selftest',
  asyncHandler(async (req, res) => {
    const cfg = await getLlmCfg();
    if (!cfg.key) {
      res.status(400).json({ success: false, message: '未配置 API Key' });
      return;
    }
    const messageService = container.get<MessageService>('MessageService');
    const question = String(req.body?.question || '').trim();
    if (!question) {
      res.status(400).json({ success: false, message: '请输入买家问法' });
      return;
    }
    const result = await messageService.wikiSelfTest(cfg, question);
    res.json({ success: true, data: result });
  }),
);

export default router;
