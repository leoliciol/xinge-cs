import socketIo from 'socket.io';
import { ReplyDTO, IGetReplyFunc, IGetDefaultReplyFunc } from '../../types';
import {
  emitAndWait,
  downloadImage,
  fsExists,
  isValidImageFile,
} from '../../utils';
import { AdvancedQRCodeReader } from '../../utils/qrcode';
import { LoggerService } from './loggerService';

export class DispatchService {
  getReply: IGetReplyFunc;

  getDefReply: IGetDefaultReplyFunc;

  /** 幂等：同一会话同一消息 5 分钟内只回复一次 */
  private recentReplies: Map<string, number> = new Map();

  constructor(
    private log: LoggerService,
    private io: socketIo.Server,
    private send: (channel: string, ...args: any[]) => void,
  ) {
    this.io = io;
    this.log = log;
    this.send = send;
  }

  public init(
    getReply: IGetReplyFunc,
    getDefReply: IGetDefaultReplyFunc,
  ): void {
    this.getReply = getReply;
    this.getDefReply = getDefReply;
  }

  public registerHandlers(socket: socketIo.Socket): void {
    socket.on('messageService-broadcast', async (msg: any, callback) => {
      const { event, data } = msg;
      this.receiveBroadcast(msg);

      callback({
        event,
        data,
      });
    });

    socket.on('messageService-getMessages', async (data, callback) => {
      let replied = false;
      const safeCallback = (reply: ReplyDTO) => {
        if (replied) return;
        replied = true;
        try {
          callback(reply);
        } catch (error) {
          console.error('callback failed', error);
        }
      };

      const { ctx, msgs } = data || {};
      const ctxMap = new Map<string, string>();
      Object.keys(ctx || {}).forEach((key) => {
        ctxMap.set(key, (ctx as any)[key]);
      });

      try {
        const dedupeKey = this.buildDedupeKey(ctxMap, msgs || []);
        if (this.isDuplicate(dedupeKey)) {
          this.log.info(
            `[${ctxMap.get('CTX_APP_ID')}/${ctxMap.get('CTX_INSTANCE_ID')}] 重复消息，已跳过`,
          );
          safeCallback({ type: 'NO_REPLY', content: '' });
          return;
        }

        const reply = await this.getReply(ctxMap, msgs);
        safeCallback(reply);
      } catch (error) {
        console.error('messageService-getMessages failed', error);
        try {
          const fallback = await this.getDefReply(ctxMap);
          safeCallback(fallback);
        } catch (fallbackError) {
          safeCallback({ type: 'TEXT', content: '稍等，我马上为您核对～' });
        }
      }
    });
  }

  private buildDedupeKey(ctx: Map<string, string>, msgs: any[]): string {
    const appId = ctx.get('CTX_APP_ID') || '';
    const instanceId = ctx.get('CTX_INSTANCE_ID') || '';
    const username = ctx.get('CTX_USERNAME') || '';
    const lastOther = [...msgs].reverse().find((m) => m && m.role === 'OTHER');
    const msgId =
      lastOther?.id || lastOther?.msgId || lastOther?.messageId || '';
    const fingerprint = msgId
      ? `id:${msgId}`
      : `c:${lastOther?.sender || ''}|${lastOther?.content || ''}|${msgs.length}`;
    return `${appId}|${instanceId}|${username}|${fingerprint}`;
  }

  private isDuplicate(key: string): boolean {
    const now = Date.now();
    const expireAt = this.recentReplies.get(key);
    if (expireAt && expireAt > now) return true;

    this.recentReplies.set(key, now + 5 * 60 * 1000);
    if (this.recentReplies.size > 500) {
      this.recentReplies.forEach((value, mapKey) => {
        if (value <= now) this.recentReplies.delete(mapKey);
      });
    }
    return false;
  }

  public receiveBroadcast(msg: any): void {
    this.send('broadcast', msg);
  }

  public async checkHealth(): Promise<boolean> {
    try {
      return await this.io.timeout(5000).emitWithAck('systemService-health');
    } catch (error) {
      console.error('Failed to check health', error);
      return false;
    }
  }

  public async action(
    app_id: string,
    cfg: {
      [key: string]: string | number | boolean;
    },
  ) {
    await emitAndWait(this.io, 'strategyService-run', {
      app_id,
      cfg,
    });
  }

  public async stop(app_id: string) {
    await emitAndWait(this.io, 'strategyService-stop', {
      app_id,
    });
  }

  public async ocrImage(image_path: string): Promise<string> {
    let localImagePath: string;

    try {
      if (
        image_path.startsWith('http://') ||
        image_path.startsWith('https://')
      ) {
        localImagePath = await downloadImage(image_path);
      } else {
        localImagePath = image_path;
      }

      if (!(await fsExists(localImagePath))) {
        throw new Error('Image file does not exist');
      }

      if (!isValidImageFile(localImagePath)) {
        throw new Error('Invalid image file format');
      }

      const value = await emitAndWait<{
        text: string;
        success: boolean;
        message: string;
      }>(this.io, 'strategyService-ocr', {
        image_path: localImagePath,
      });

      if (value.success) {
        return value.text;
      }

      throw new Error(value.message);
    } catch (error) {
      this.log.info(`未从图片中取得任何文字信息: ${error}`);
      return '';
    }
  }

  public async qrCodeExtract(image_path: string): Promise<string> {
    try {
      const value = await AdvancedQRCodeReader.readQRCodes(image_path);
      if (value) {
        // 合并所有二维码信息
        return value.map((v) => v.data).join('\n');
      }

      throw new Error('No QR code found in the image');
    } catch (error) {
      this.log.debug(`未从图片中取得任何二维码信息: ${error}`);
      return '';
    }
  }
}
