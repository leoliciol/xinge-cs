import {
  ILogger,
  IActionFunc,
  IStopFunc,
  StrategyInfo,
  PlatformTypeEnum,
  EnvironmentTypeEnum,
  LogInstance,
  IGetGenericConfigFunc,
} from '../../types';
import { Lifecycle } from '../base';

export class Qianniu implements Lifecycle {
  instance_id: number = 121987;

  log: ILogger;

  static info(): StrategyInfo {
    return {
      id: 'win_qianniu',
      type: PlatformTypeEnum.E_COMMERCE,
      name: '千牛',
      avatar: 'https://qianniu.1688.com/favicon.ico',
      desc: '淘宝千牛自动回复',
      env: EnvironmentTypeEnum.DESKTOP,
      impl: true,
      help: `这里我们简单介绍下千牛的设置。

首先在登录时选择多店铺模式进入

![](https://image.quicktoolset.top/img202408182227163.png)

![](https://image.quicktoolset.top/img202408182227840.png)

到设置里面打开讲述人模式

![](https://image.quicktoolset.top/img202407040004943.png)

再设置为气泡模式

> 注意，这个气泡模式可能开启了多店铺后，它每个店铺需要独立设置

![](https://image.quicktoolset.top/img202407040005257.png)

然后记得关闭千牛的自动回复功能，否则会影响 ChatGPT 的回复

![](https://image.quicktoolset.top/img202407040950141.png)

最后重启千牛

注意：如果回复太慢有可能是您的 GPT 太慢了，导致回复也很慢，可以先关掉 GPT，然后打开关键词回复试试，如果能正常回复了，说明不是懒人客服的问题。`,
    };
  }

  constructor(
    instance_id: number,
    log: ILogger,
    private getConfig: IGetGenericConfigFunc,
    private actionFunc: IActionFunc,
    private stopFunc: IStopFunc,
  ) {
    this.instance_id = instance_id;
    this.log = log;
    this.actionFunc = actionFunc;
    this.stopFunc = stopFunc;
    this.getConfig = getConfig;
  }

  start(): Promise<void> {
    return new Promise((resolve) => {
      console.log('千牛 start');
      resolve();
    });
  }

  async action() {
    try {
      const cfg = await this.getConfig(Qianniu.info().id, this.instance_id);
      const maxLength = cfg.truncateWordCount;
      const splitKey = cfg.truncateWordKey;
      const { hasTransferReply } = cfg;
      const { transferReplyMatch } = cfg;
      const { defaultTransferReply } = cfg;

      await this.actionFunc('win_qianniu', {
        truncate_word_key: splitKey,
        truncate_word_count: maxLength,
        has_transfer_reply: hasTransferReply,
        transfer_user: transferReplyMatch,
        default_transfer_reply: defaultTransferReply,
      });
    } catch (error: any) {
      this.log.error(
        `千牛运行错误：${error.message || error}`,
        this.getLogInstance(),
      );
    }
  }

  async stop() {
    try {
      await this.stopFunc('win_qianniu');
    } catch (error: any) {
      this.log.error(
        `千牛停止错误：${error.message || error}`,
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
