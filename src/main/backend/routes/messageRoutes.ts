import express from 'express';
import asyncHandler from 'express-async-handler';
import { MessageController } from '../controllers/messageController';
import container from './Container';

const router = express.Router();

router.post(
  '/session',
  asyncHandler(async (req, res) => {
    const { page, pageSize, keyword, platformId } = req.body;
    const messageController =
      container.get<MessageController>('MessageController');
    const data = await messageController.getSessions({
      page,
      pageSize,
      keyword,
      platformId,
    });
    res.json({ success: true, data });
  }),
);

router.post(
  '/list',
  asyncHandler(async (req, res) => {
    const { sessionId } = req.body;
    const messageController =
      container.get<MessageController>('MessageController');
    const data = await messageController.getMessages(sessionId);
    res.json({ success: true, data });
  }),
);

router.get(
  '/excel',
  asyncHandler(async (req, res) => {
    try {
      const messageController =
        container.get<MessageController>('MessageController');
      const path = await messageController.exportExcel();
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
