import { StrategyServiceStatusEnum } from '../types';

class GlobalVariable {
  /**
   * 系统全局的变量信息
   */
  contextCount: number = 20;

  status: StrategyServiceStatusEnum = StrategyServiceStatusEnum.STOPPED;

  // // 小红书配置自动回关
  // autoFollow: boolean = true;

  // 抖店默认回复检查，如果检查到这个关键词，也当作没有回复
  // jinritemaiDefaultReply: string = '很高兴为您服务，请问有什么可以帮您？';

  // 回复分词
  truncateWordKey: string = '';

  truncateWordCount: number = 210;

  // 小红书千帆客户端地址
  xiaohongshuEvaPath: string = '';
}

const G_V = new GlobalVariable();

export default G_V;
