import express from 'express';
import asyncHandler from 'express-async-handler';
import { StrategyService } from '../services/strategyService';
import { AppService } from '../services/appService';
import { ConfigService } from '../services/configService';
import container from './Container';

const router = express.Router();

router.get(
  '/tasks',
  asyncHandler(async (req, res) => {
    try {
      const appService = container.get<AppService>('AppService');
      const tasks = await appService.getTasks();
      res.json({
        success: true,
        data: tasks,
      });
    } catch (error) {
      console.error(error);
      res.json({
        success: false,
        data: null,
      });
    }
  }),
);

router.post(
  '/task/add',
  asyncHandler(async (req, res) => {
    const { appId } = req.body;
    try {
      const appService = container.get<AppService>('AppService');
      const task = await appService.addTask(String(appId));
      res.json({
        success: true,
        data: task,
      });
    } catch (error) {
      res.json({
        success: false,
        error: error instanceof Error ? error.message : String(error),
        data: null,
      });
    }
  }),
);

router.post(
  '/task/remove',
  asyncHandler(async (req, res) => {
    const { taskId } = req.body;
    try {
      const appService = container.get<AppService>('AppService');
      await appService.removeTask(String(taskId));
      res.json({
        success: true,
      });
    } catch (error) {
      console.error(error);
      res.json({
        success: false,
      });
    }
  }),
);

router.post(
  '/task/pause',
  asyncHandler(async (req, res) => {
    const { appId, taskId, isPaused } = req.body;
    try {
      const appService = container.get<AppService>('AppService');
      if (taskId) {
        await appService.pauseTask(String(taskId), isPaused);
      } else if (appId) {
        await appService.pauseApp(String(appId), isPaused);
      }
      res.json({
        success: true,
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

router.get(
  '/platform/all',
  asyncHandler(async (req, res) => {
    const strategyService = container.get<StrategyService>('StrategyService');
    const data = await strategyService.getAppInfos();

    // 再去检查是否有任务未暂停的，如果全部暂停了，或者没有任务，is_paused 就是 true
    const appService = container.get<AppService>('AppService');
    const tasks = await appService.getTasks();
    const taskMap = new Map<string, boolean>();
    tasks.forEach((task) => {
      if (task.is_paused) {
        taskMap.set(task.app_id, task.is_paused);
      }
    });

    const results =
      data?.map((item) => {
        const isPaused = taskMap.get(item.id) || false;
        return {
          ...item,
          is_paused: isPaused,
          taskCount: tasks.filter((task) => task.app_id === item.id).length,
        };
      }) || [];

    res.json({
      success: results && results.length > 0,
      data: results,
    });
  }),
);

router.get(
  '/config/active-list',
  asyncHandler(async (req, res) => {
    const { appId, instanceId } = req.query;
    const configService = container.get<ConfigService>('ConfigService');
    const active = await configService.checkConfigActive({
      appId: appId ? String(appId) : undefined,
      instanceId: instanceId ? String(instanceId) : undefined,
    });

    res.json({
      success: true,
      data: {
        active,
      },
    });
  }),
);

router.post(
  '/config/active',
  asyncHandler(async (req, res) => {
    const { appId, instanceId, active } = req.body;
    const configService = container.get<ConfigService>('ConfigService');
    await configService.activeConfig({
      appId: appId ? String(appId) : undefined,
      instanceId: instanceId ? String(instanceId) : undefined,
      active,
    });
    res.json({
      success: true,
    });
  }),
);

router.post(
  '/config/sync',
  asyncHandler(async (req, res) => {
    try {
      const strategyService = container.get<StrategyService>('StrategyService');
      await strategyService.syncConfig();
      res.json({ success: true });
    } catch (error) {
      if (error instanceof Error) {
        res.status(500).json({ success: false, message: error.message });
      }
    }
  }),
);

export default router;
