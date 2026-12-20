import express from 'express';
import cors from 'cors';
import syspath from 'path';
import bodyParser from 'body-parser';
import http from 'http';
import { Server } from 'socket.io';
import { app } from 'electron';
import { sequelize } from './ormconfig';
import { ConfigService } from './services/configService';
import { MessageController } from './controllers/messageController';
import { KeywordReplyController } from './controllers/keywordReplyController';
import { MessageService } from './services/messageService';
import { DispatchService } from './services/dispatchService';
import { PluginService } from './services/pluginService';
import { AppService } from './services/appService';
import { LoggerService } from './services/loggerService';
import { StrategyService } from './services/strategyService';
import { knowledgeService } from './services/knowledgeService';
import { wikiStore } from './services/wikiStore';
import { Session } from './entities/session';
import { CTX_APP_ID, CTX_APP_NAME, CTX_INSTANCE_ID } from './constants';
import container from './routes/Container';
import routes from './routes';

class BKServer {
  private app: express.Application;

  private port: number;

  private server: http.Server;

  private io: Server;

  private configService: ConfigService;

  private messageController: MessageController;

  private keywordReplyController: KeywordReplyController;

  private messageService: MessageService;

  private pluginService: PluginService;

  private dispatchService: DispatchService;

  private strategyService: StrategyService;

  private loggerService: LoggerService;

  private appService: AppService;

  constructor(port: number, send: (channel: string, ...args: any[]) => void) {
    this.app = express();
    this.app.use(bodyParser.json());
    this.app.use(cors());
    this.port = port;

    this.server = http.createServer(this.app);
    this.io = new Server(this.server, {
      cors: {
        origin: '*',
        methods: ['GET', 'POST'],
      },
      connectionStateRecovery: {
        maxDisconnectionDuration: 2 * 60 * 1000,
        skipMiddlewares: true,
        // 配置使用 websocket
      },
      transports: ['websocket'],
    });

    this.configService = new ConfigService();
    this.messageController = new MessageController();
    this.keywordReplyController = new KeywordReplyController(port);
    this.loggerService = new LoggerService(send);

    this.dispatchService = new DispatchService(
      this.loggerService,
      this.io,
      send,
    );

    this.messageService = new MessageService(
      this.loggerService,
      this.dispatchService,
      this.keywordReplyController,
    );

    this.pluginService = new PluginService(
      this.loggerService,
      this.configService,
      this.messageService,
    );

    this.strategyService = new StrategyService(
      this.loggerService,
      this.configService,
      this.messageService,
      this.messageController,
      this.pluginService,
      this.dispatchService,
    );

    this.appService = new AppService(this.strategyService, sequelize);

    // 初始化本地知识库表（仅新增，不改现有表）
    knowledgeService.init().catch((error) => {
      console.error('Knowledge base init failed:', error);
    });
    wikiStore.init().catch((error) => {
      console.error('Wiki store init failed:', error);
    });

    container.register('ConfigService', this.configService);
    container.register('MessageController', this.messageController);
    container.register('KeywordReplyController', this.keywordReplyController);
    container.register('MessageService', this.messageService);
    container.register('PluginService', this.pluginService);
    container.register('DispatchService', this.dispatchService);
    container.register('StrategyService', this.strategyService);
    container.register('LoggerService', this.loggerService);
    container.register('AppService', this.appService);

    this.configureSocketIO();
    this.setupRoutes();
    // 开启定时任务
    setInterval(() => {
      this.appService.initTasks();
    }, 5 * 1000);

    // 开启 strategy
    (async () => {
      try {
        await this.strategyService.setup();
        console.log('Strategy setup completed successfully');
      } catch (error) {
        console.error('Strategy setup failed:', error);
      }
    })();
  }

  private configureSocketIO(): void {
    this.io.on('connection', (socket) => {
      console.log('Client connected registerHandlers');
      this.dispatchService.registerHandlers(socket);

      socket.on('disconnect', () => {
        console.log('user disconnected');
        // 再关闭这个连接绑定的事件处理器
        socket.removeAllListeners();
      });
    });
  }

  private setupRoutes(): void {
    const RESOURCES_PATH = app.isPackaged
      ? syspath.join(process.resourcesPath, 'assets')
      : syspath.join(__dirname, '../../../assets');

    this.app.use('/assets', express.static(RESOURCES_PATH));

    // 本地调试聊天（不登录平台）
    this.app.post('/api/v1/chat/debug', async (req, res) => {
      try {
        const body = req.body || {};
        const mode = body.mode === 'real' ? 'real' : 'empty';
        const incoming = Array.isArray(body.messages) ? body.messages.slice(-20) : [];
        const msgs = incoming
          .filter((m: any) => m && typeof m.content === 'string' && m.content.trim())
          .map((m: any) => ({
            sender: m.role === 'SELF' ? 'BOT' : 'BUYER',
            role: m.role === 'SELF' ? 'SELF' : 'OTHER',
            type: 'TEXT',
            content: m.content.slice(0, 2000),
          }));
        if (!msgs.length) {
          res.status(400).json({ success: false, message: '消息不能为空' });
          return;
        }

        const ctx = new Map<string, string>();
        ctx.set(CTX_APP_NAME, '抖店');
        ctx.set(CTX_APP_ID, 'jinritemai');
        ctx.set(CTX_INSTANCE_ID, '0');
        if (mode === 'real') {
          const session = await Session.findOne({
            order: [['created_at', 'DESC']],
          });
          if (session && session.context) {
            const raw: any = session.context;
            const entries: [string, string][] = Array.isArray(raw)
              ? raw
              : JSON.parse(String(raw));
            entries.forEach(([k, v]) => k && ctx.set(k, String(v ?? '')));
          }
        }

        const cfg = await this.configService.get(ctx);
        const startedAt = Date.now();
        const reply = await this.messageService.getReply(cfg, ctx, msgs);
        res.json({
          success: true,
          data: {
            reply: reply.content,
            type: reply.type,
            latencyMs: Date.now() - startedAt,
            model: cfg.model,
            mode,
          },
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          message: error instanceof Error ? error.message : String(error),
        });
      }
    });

    this.app.use('/api/v1', routes);
  }

  // 启动服务器的方法
  start() {
    return new Promise((resolve, reject) => {
      this.server = this.server
        .listen(this.port, () => {
          console.log(`Server is running on http://localhost:${this.port}`);
          resolve(true);
        })
        .on('error', reject);
    });
  }

  // 停止服务器的方法
  stop() {
    return new Promise((resolve, reject) => {
      if (this.server) {
        this.server.close((err: any) => {
          if (err) {
            reject(err);
            return;
          }
          resolve(true);
        });
      } else {
        reject(new Error('Server not initialized'));
      }
    });
  }
}

export default BKServer;
