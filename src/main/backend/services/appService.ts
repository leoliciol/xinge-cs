import { Sequelize } from 'sequelize';
import { StrategyService } from './strategyService';
import { Instance, InstanceType } from '../entities/instance';
import { Config } from '../entities/config';
import { Plugin } from '../entities/plugin';

export class AppService {
  private strategyService: StrategyService;

  private sequelize: Sequelize;

  constructor(strategyService: StrategyService, sequelize: Sequelize) {
    this.strategyService = strategyService;
    this.sequelize = sequelize;
  }

  public async getTasks(): Promise<InstanceType[]> {
    const instances = await Instance.findAll();
    return instances.map((instance) => ({
      task_id: String(instance.id),
      app_id: instance.app_id,
      created_at: instance.created_at,
      trigger_count: instance.trigger_count,
      is_paused: instance.is_paused,
    }));
  }

  /**
   * 初始化全部任务
   */
  public async initTasks(): Promise<void> {
    const instances = await Instance.findAll();
    await this.strategyService.updateTasks(instances);
  }

  /**
   * 添加一个任务
   */
  public async addTask(appId: string): Promise<Instance | null> {
    // Win 类型的任务只能有一个，所以先检查是否已经存在
    const isWin = appId.includes('win_');
    if (isWin) {
      const winTask = await Instance.findOne({
        where: { app_id: appId },
      });
      if (winTask) {
        throw new Error('客户端平台当前版本只支持一个任务');
      }
    }

    // 使用事务
    const instance = await Instance.create({
      app_id: appId,
      created_at: new Date(),
      is_paused: false,
      trigger_count: 0,
    });

    // 取得全部 Tasks 然后全部更新
    const tasks = await Instance.findAll();
    const result = await this.strategyService.updateTasks(tasks);
    if (!result || result.length === 0) {
      throw new Error('添加任务失败，请重新尝试');
    }

    return instance;
  }

  public async pauseTask(taskId: string, isPaused: boolean): Promise<boolean> {
    const instance = await Instance.findByPk(taskId);
    if (!instance) {
      return false;
    }

    instance.is_paused = isPaused;
    await instance.save();

    return true;
  }

  public async pauseApp(appId: string, isPaused: boolean): Promise<boolean> {
    const instances = await Instance.findAll({
      where: { app_id: appId },
    });

    if (!instances || instances.length === 0) {
      return false;
    }

    for (const instance of instances) {
      instance.is_paused = isPaused;
      await instance.save();
    }

    return true;
  }

  public async addReplyCount(taskId: string): Promise<boolean> {
    const instance = await Instance.findByPk(taskId);
    if (!instance) {
      return false;
    }

    instance.trigger_count += 1;
    await instance.save();

    return true;
  }

  /**
   * 移除一个任务
   */
  public async removeTask(taskId: string): Promise<boolean> {
    const instance = await Instance.findByPk(taskId);

    if (!instance) {
      return false;
    }

    await instance.destroy();

    // 找到对应的 Config 删除
    const config = await Config.findOne({
      where: { instance_id: taskId },
    });
    if (config) {
      // 检查是否使用插件
      if (config.plugin_id) {
        const plugin = await Plugin.findOne({
          where: { id: config.plugin_id },
        });
        if (plugin) {
          await plugin.destroy();
        }
      }

      await config.destroy();
    }

    // 取得全部 Tasks 然后全部更新
    const tasks = await Instance.findAll();
    await this.strategyService.updateTasks(tasks);

    return true;
  }
}
