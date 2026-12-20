import {
  ILogger,
  IActionFunc,
  IStopFunc,
  StrategyInfo,
  PlatformTypeEnum,
  EnvironmentTypeEnum,
  LogInstance,
} from '../../types';
import { Lifecycle } from '../base';
import G_V from '../globalState';

export class Jinmai implements Lifecycle {
  instance_id: number = 114514;

  log: ILogger;

  static info(): StrategyInfo {
    return {
      id: 'win_jinmai',
      type: PlatformTypeEnum.E_COMMERCE,
      name: '京卖',
      avatar: 'https://shop.jd.com/jdm/favicon.ico',
      desc: '京卖平台自动回复',
      env: EnvironmentTypeEnum.DESKTOP,
      impl: true,
    };
  }

  constructor(
    instance_id: number,
    log: ILogger,
    private actionFunc: IActionFunc,
    private stopFunc: IStopFunc,
  ) {
    this.instance_id = instance_id;
    this.log = log;
    this.actionFunc = actionFunc;
    this.stopFunc = stopFunc;
  }

  start(): Promise<void> {
    return new Promise((resolve) => {
      console.log('京卖 start');
      resolve();
    });
  }

  async action() {
    try {
      const maxLength = G_V.truncateWordCount;
      const splitKey = G_V.truncateWordKey;

      await this.actionFunc('win_jinmai', {
        truncate_word_key: splitKey,
        truncate_word_count: maxLength,
      });
    } catch (error: any) {
      this.log.error(
        `京卖运行错误：${error.message || error}`,
        this.getLogInstance(),
      );
    }
  }

  async stop() {
    try {
      await this.stopFunc('win_jinmai');
    } catch (error: any) {
      this.log.error(
        `京卖停止错误：${error.message || error}`,
        this.getLogInstance(),
      );
    }
  }

  async loadStorageState(): Promise<void> {
    return new Promise((resolve) => {
      resolve();
    });
  }

  async saveStorageState(): Promise<void> {
    return new Promise((resolve) => {
      resolve();
    });
  }

  async deleteStorageState(): Promise<void> {
    return new Promise((resolve) => {
      resolve();
    });
  }

  getLogInstance(): LogInstance {
    const { id, avatar } = Object.getPrototypeOf(this).constructor.info();
    return {
      id: `${this.instance_id}`,
      app_id: id,
      avatar,
    };
  }
}
