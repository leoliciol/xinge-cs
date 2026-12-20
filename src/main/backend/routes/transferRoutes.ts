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
    const { page = 1, page_size: pageSize, app_id: appId } = req.query;

    const query = {
      page,
      pageSize,
      appId,
    } as any;

    const keywordReplyController = container.get<KeywordReplyController>(
      'KeywordReplyController',
    );
    const { total, transferKeywords } =
      await keywordReplyController.listTransferKeywords(query);

    const data = transferKeywords;
    const strategyService = container.get<StrategyService>('StrategyService');
    const ptfs = await strategyService.getAppInfos();

    const ptfMap = new Map(ptfs.map((ptf) => [ptf.id, ptf]));
    const results: any[] = [];
    data.forEach((item) => {
      const ptfId = item.app_id;
      const ptf = ptfMap.get(ptfId);

      const result = {
        id: item.id,
        keyword: item.keyword,
        has_regular: item.has_regular,
        fuzzy: item.fuzzy,
        app_id: item.app_id,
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
    const { app_id: appId, keyword, has_regular, fuzzy } = req.body;
    const keywordReplyController = container.get<KeywordReplyController>(
      'KeywordReplyController',
    );
    await keywordReplyController.createTransfer({
      app_id: appId,
      keyword,
      has_regular,
      fuzzy,
    });
    res.json({ success: true });
  }),
);

router.post(
  '/update',
  asyncHandler(async (req, res) => {
    const { id, app_id: appId, keyword, has_regular, fuzzy } = req.body;
    const keywordReplyController = container.get<KeywordReplyController>(
      'KeywordReplyController',
    );
    await keywordReplyController.updateTransfer(id, {
      app_id: appId,
      keyword,
      has_regular,
      fuzzy,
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
    await keywordReplyController.deleteTransfer(id);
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
      await keywordReplyController.importTransferExcel(path);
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
      const path = await keywordReplyController.exportTransferExcel();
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
