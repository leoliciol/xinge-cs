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

export class Wecom implements Lifecycle {
  instance_id: number = 121987;

  log: ILogger;

  static info(): StrategyInfo {
    return {
      id: 'win_wecom',
      type: PlatformTypeEnum.HOT,
      name: '企微(Bate版)',
      avatar:
        'https://wwcdn.weixin.qq.com/node/wwnl/wwnl/style/images/independent/favicon/favicon_32h$a41a4426.png',
      desc: '企业微信自动回复',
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
      console.log('企微 start');
      resolve();
    });
  }

  async action() {
    try {
      const maxLength = G_V.truncateWordCount;
      const splitKey = G_V.truncateWordKey;

      await this.actionFunc('win_wecom', {
        truncate_word_key: splitKey,
        truncate_word_count: maxLength,
      });
    } catch (error: any) {
      // 如果错误是 operation has timed out，那么就是超时了，不需要打印错误日志
      if (error.message === 'operation has timed out') {
        return;
      }

      this.log.warn(
        `企微运行错误：${error.message || error}`,
        this.getLogInstance(),
      );
    }
  }

  async stop() {
    try {
      await this.stopFunc('win_wecom');
    } catch (error: any) {
      this.log.error(
        `企微停止错误：${error.message || error}`,
        this.getLogInstance(),
      );
    }
  }

  async loadStorageState() {
    console.log('loadStorageState');
  }

  async saveStorageState(): Promise<void> {
    console.log('saveStorageState');
  }

  async deleteStorageState(): Promise<void> {
    console.log('deleteStorageState');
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
