import { ILogger, LogData, LogInstance } from '../../types';

export class LoggerService implements ILogger {
  constructor(private send: (channel: string, ...args: any[]) => void) {
    this.send = send;
  }

  private sendLog(
    event: string,
    level: string,
    msg: string,
    ...additionalParams: any[]
  ) {
    const instance = additionalParams[0] as LogInstance; // 从额外参数中提取 InstanceId
    const logData: LogData = {
      time: new Date().toLocaleTimeString(),
      content: msg,
      level,
      ...(instance && { instance }), // 如果 instanceId 存在，则添加到 logData
      params: additionalParams.slice(1), // 剩余参数
    };

    this.send('broadcast', {
      event,
      data: logData,
    });
  }

  public debug(msg: string, ...additionalParams: any[]) {
    console.debug('[DEBUG]', msg, ...additionalParams);
    this.sendLog('log_show', 'DEBUG', msg, ...additionalParams);
  }

  public log(msg: string, ...additionalParams: any[]) {
    console.log(msg, ...additionalParams);
    this.sendLog('log_show', 'INFO', msg, ...additionalParams);
  }

  public error(msg: string, ...additionalParams: any[]) {
    console.error('[ERROR]', msg, ...additionalParams);
    this.sendLog('log_show', 'ERROR', msg, ...additionalParams);
  }

  public info(msg: string, ...additionalParams: any[]) {
    console.info('[INFO]', msg, ...additionalParams);
    this.sendLog('log_show', 'INFO', msg, ...additionalParams);
  }

  public warn(msg: string, ...additionalParams: any[]) {
    console.warn('[WARN]', msg, ...additionalParams);
    this.sendLog('log_show', 'WARN', msg, ...additionalParams);
  }

  public success(msg: string, ...additionalParams: any[]) {
    console.log('[SUCCESS]', msg, ...additionalParams);
    this.sendLog('log_show', 'SUCCESS', msg, ...additionalParams);
  }
}
