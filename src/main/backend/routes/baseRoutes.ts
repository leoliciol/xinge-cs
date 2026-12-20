import express from 'express';
import asyncHandler from 'express-async-handler';
import { ConfigService } from '../services/configService';
import { StrategyService } from '../services/strategyService';
import { MessageService } from '../services/messageService';
import { checkChromePath } from '../../utils/playwright';
import container from './Container';

const router = express.Router();

router.get(
  '/setting',
  asyncHandler(async (req, res) => {
    const { appId, instanceId, type } = req.query;

    console.log('get setting', appId, instanceId, type);

    const data = {
      appId: appId ? String(appId) : undefined,
      instanceId: instanceId ? String(instanceId) : undefined,
      type: type ? String(type) : ('generic' as any),
    };

    const configService = container.get<ConfigService>('ConfigService');
    const obj = await configService.getConfigByType(data);
    const active = await configService.checkConfigActive(data);

    res.json({
      success: true,
      data: {
        ...obj,
        active,
      },
    });
  }),
);

router.post(
  '/setting',
  asyncHandler(async (req, res) => {
    const { appId, instanceId, type, cfg } = req.body;
    const data = {
      appId: appId ? String(appId) : undefined,
      instanceId: instanceId ? String(instanceId) : undefined,
      type: type ? String(type) : 'generic',
      cfg,
    };

    const configService = container.get<ConfigService>('ConfigService');
    const strategyService = container.get<StrategyService>('StrategyService');

    await configService.updateConfigByType(data);
    await strategyService.syncConfig();
    res.json({ success: true });
  }),
);

router.get(
  '/health',
  asyncHandler(async (req, res) => {
    // try {
    //   const dispatchService = container.get<DispatchService>('DispatchService');
    //   const resp = await dispatchService.checkHealth();
    //   if (resp) {
    //     res.json({
    //       success: true,
    //       data: true,
    //     });
    //   }
    // } catch (error) {
    //   console.error(error);
    res.json({
      success: true,
      data: true,
    });
    // }
  }),
);

router.post(
  '/gpt/health',
  asyncHandler(async (req, res) => {
    const { cfg } = req.body;
    try {
      const messageService = container.get<MessageService>('MessageService');
      const resp = await messageService.checkGptHealth(cfg);
      res.json(resp);
    } catch (error) {
      console.error(error);
      res.json({
        success: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }),
);

router.post(
  '/chrome/check',
  asyncHandler(async (req, res) => {
    const { chromePath } = req.body;

    try {
      const resp = await checkChromePath(chromePath);
      res.json({
        success: true,
        data: resp,
      });
    } catch (error) {
      console.error(error);
      res.json({
        success: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }),
);

router.post(
  '/logout',
  asyncHandler(async (req, res) => {
    const configService = container.get<ConfigService>('ConfigService');
    await configService.loginLazy({ token: '' });
    res.json({ success: true });
  }),
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { token } = req.body;
    const configService = container.get<ConfigService>('ConfigService');
    await configService.loginLazy({ token });
    res.json({ success: true });
  }),
);

router.post(
  '/pause',
  asyncHandler(async (req, res) => {
    const { paused } = req.body;
    const configService = container.get<ConfigService>('ConfigService');
    await configService.pauseDriver({ hasPaused: paused });
    res.json({ success: true });
  }),
);

export default router;
