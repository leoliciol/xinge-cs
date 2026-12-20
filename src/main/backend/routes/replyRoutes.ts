import express from 'express';
import asyncHandler from 'express-async-handler';
import { shell } from 'electron';
import { StrategyService } from '../services/strategyService';
import { KeywordReplyController } from '../controllers/keywordReplyController';
import container from './Container';

const router = express.Router();

router.get(
  '/list',
  asyncHandler(async (req, res) => {
    const { page = 1, page_size: pageSize, ptf_id: platformId } = req.query;

    const query = {
      page,
      pageSize,
      platformId,
    } as any;

    const keywordReplyController = container.get<KeywordReplyController>(
      'KeywordReplyController',
    );
    const { total, autoReplies } = await keywordReplyController.list(query);

    const data = autoReplies;
    const strategyService = container.get<StrategyService>('StrategyService');
    const ptfs = await strategyService.getAppInfos();

    const ptfMap = new Map(ptfs.map((ptf) => [ptf.id, ptf]));
    const results: any[] = [];
    data.forEach((item) => {
      const ptfId = item.platform_id;
      const ptf = ptfMap.get(ptfId);

      const result = {
        id: item.id,
        platform_id: item.platform_id,
        keyword: item.keyword,
        reply: item.reply,
        mode: item.mode,
        fuzzy: item.fuzzy,
        has_regular: item.has_regular,
        app_name: ptf ? ptf.name : '全局',
      };

      results.push(result);
    });

    res.json({
      success: true,
      data: results,
      total,
      page,
      page_size: pageSize,
    });
  }),
);

router.post(
  '/create',
  asyncHandler(async (req, res) => {
    const {
      platform_id: platformId,
      keyword,
      reply,
      mode,
      fuzzy,
      has_regular,
    } = req.body;
    const keywordReplyController = container.get<KeywordReplyController>(
      'KeywordReplyController',
    );
    await keywordReplyController.create({
      mode,
      platform_id: platformId,
      keyword,
      reply,
      fuzzy,
      has_regular,
    });
    res.json({ success: true });
  }),
);

router.post(
  '/update',
  asyncHandler(async (req, res) => {
    const {
      id,
      platform_id: platformId,
      keyword,
      reply,
      mode,
      fuzzy,
      has_regular,
    } = req.body;
    const keywordReplyController = container.get<KeywordReplyController>(
      'KeywordReplyController',
    );
    await keywordReplyController.update(id, {
      mode,
      platform_id: platformId,
      keyword,
      reply,
      fuzzy,
      has_regular,
    });
    res.json({ success: true });
  }),
);

router.post(
  '/delete',
  asyncHandler(async (req, res) => {
    const { id } = req.body;
    const keywordReplyController = container.get<KeywordReplyController>(
      'KeywordReplyController',
    );
    await keywordReplyController.delete(id);
    res.json({ success: true });
  }),
);

router.post(
  '/excel',
  asyncHandler(async (req, res) => {
    const { path } = req.body;
    try {
      const keywordReplyController = container.get<KeywordReplyController>(
        'KeywordReplyController',
      );
      await keywordReplyController.importExcel(path);
      res.json({ success: true });
    } catch (error) {
      // @ts-ignore
      res.status(500).json({ success: false, message: error.message });
    }
  }),
);
router.get(
  '/excel',
  asyncHandler(async (req, res) => {
    try {
      const keywordReplyController = container.get<KeywordReplyController>(
        'KeywordReplyController',
      );
      const path = await keywordReplyController.exportExcel();
      shell.openPath(path);
      res.json({ success: true, data: path });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }),
);

export default router;
