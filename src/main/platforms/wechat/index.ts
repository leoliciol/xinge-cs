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

export class Wechat implements Lifecycle {
  instance_id: number = 21213;

  log: ILogger;

  static info(): StrategyInfo {
    return {
      id: 'win_wechat',
      type: PlatformTypeEnum.HOT,
      name: '微信',
      avatar: 'https://res.wx.qq.com/a/wx_fed/assets/res/NTI4MWU5.ico',
      desc: '微信自动回复',
      env: EnvironmentTypeEnum.DESKTOP,
      impl: true,
      help: `# 微信客服的使用方式
首先确保微信打开，并且已经登录，然后再启动懒人客服。

## 回复错误
如果微信发送消息失败，检查一下日志是不是这样展示的

![](https://image.quicktoolset.top/img202408162237577.png)

如果是，请不要遮挡住微信的输入框，避免挡住了句柄，导致无法输入内容。

![](https://image.quicktoolset.top/img202408162239486.png)

以上区域是微信的输入框，不要遮挡住这个区域。

然后避免手动去操作微信，让软件自动发送消息。

## 回复无法发出去
如果回复内容，出现在了输入框里，但是无法发出去，检查一下设置里面的快捷键

![](https://image.quicktoolset.top/img202408251307051.png)

需要把这个发送消息改成 "Enter" 键，然后再试试看。`,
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
      console.log('微信 start');
      resolve();
    });
  }

  async action() {
    try {
      const maxLength = G_V.truncateWordCount;
      const splitKey = G_V.truncateWordKey;

      await this.actionFunc('win_wechat', {
        truncate_word_key: splitKey,
        truncate_word_count: maxLength,
      });
    } catch (error: any) {
      this.log.error(
        `微信运行错误：${error.message || error}`,
        this.getLogInstance(),
      );
    }
  }

  async stop() {
    try {
      await this.stopFunc('win_wechat');
    } catch (error: any) {
      this.log.error(
        `微信停止错误：${error.message || error}`,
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
