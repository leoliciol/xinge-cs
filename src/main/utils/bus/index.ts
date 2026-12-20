// bus.ts
import mitt, { Emitter, Handler } from 'mitt';

// 定义事件类型
type Events = {
  'systeam:has_paused': undefined;
};

class EventBus {
  private emitter: Emitter<Events>;

  constructor() {
    this.emitter = mitt<Events>();
  }

  // 注册事件监听
  on<Key extends keyof Events>(event: Key, handler: Handler<Events[Key]>) {
    this.emitter.on(event, handler);
  }

  // 触发事件
  emit<Key extends keyof Events>(event: Key, payload: Events[Key]) {
    this.emitter.emit(event, payload);
  }

  // 移除事件监听
  off<Key extends keyof Events>(event: Key, handler: Handler<Events[Key]>) {
    this.emitter.off(event, handler);
  }

  // 移除所有事件监听
  clear() {
    this.emitter.all.clear();
  }
}

// 导出一个全局的事件总线实例
const bus = new EventBus();

export default bus;
