import { DataTypes, Model, Sequelize } from 'sequelize';

// Extend the Model class with the attributes interface
export class Config extends Model {
  declare id: number;

  declare global: boolean;

  declare active: boolean;

  declare platform: string;

  declare platform_id: string;

  declare instance_id: string;

  declare use_plugin: boolean;

  declare plugin_id: number;

  declare extract_phone: boolean;

  declare extract_product: boolean;

  declare save_path: string;

  declare chrome_path: string;

  declare xiaohongshu_eva_path: string; // 小红书千帆客户端地址

  declare reply_speed: number;

  declare reply_random_speed: number;

  declare context_count: number;

  declare wait_humans_time: number;

  declare default_reply: string;

  declare base_url: string;

  declare key: string;

  declare llm_type: string;

  declare model: string;

  declare activation_code: string;

  declare version: string;

  declare has_paused: boolean;

  declare has_keyword_match: boolean;

  declare has_use_gpt: boolean;

  declare has_use_chatid: boolean; // 是否开启 ChatID 传递

  declare has_mouse_close: boolean; // 鼠标移动时是否自动关闭

  declare has_esc_close: boolean; // 按ESC键是否自动关闭

  declare has_open_ocr: boolean; // 是否开启OCR

  declare has_extract_qt_code: boolean; // 是否开启提取二维码

  declare has_use_goods_append: boolean; // 是否开启商品追加

  declare truncate_word_count: number; // 截断词数

  declare truncate_word_key: string; // 截断词

  declare has_transfer: boolean; // 是否开启关键词转接给其它客服

  declare has_replace: boolean; // 是否开启关键词替换

  declare jinritemai_default_reply_match: string; // 抖店默认回复

  declare realtime: boolean; // 实时回复：跳过随机等待

  declare shop_name: string; // 人设：店铺名称

  declare service_name: string; // 人设：客服名称

  declare ai_use_mode: string; // lazy, coze, normal

  declare coze_bot_id: string;

  declare coze_bot_key: string;

  declare lazy_use_app_id: string;

  declare lazy_use_open_id: string;

  declare lazy_token: string;

  declare has_transfer_reply: boolean; // 是否开启转接回复

  declare default_transfer_reply: string; // 默认转接回复

  declare transfer_reply_match: string; // 转接回复匹配

  declare auto_follow: boolean; // 小红书配置自动回关
}

export async function checkAndAddFields(sequelize: Sequelize) {
  const tableDescription = await Config.describe();

  // @ts-ignore
  if (!tableDescription.has_esc_close) {
    await sequelize.getQueryInterface().addColumn('n_config', 'has_esc_close', {
      type: DataTypes.BOOLEAN,
      allowNull: true,
      defaultValue: true,
    });
  }

  // @ts-ignore
  if (!tableDescription.truncate_word_count) {
    await sequelize
      .getQueryInterface()
      .addColumn('n_config', 'truncate_word_count', {
        type: DataTypes.INTEGER,
        allowNull: true,
        defaultValue: 4000,
      });
  }

  // @ts-ignore
  if (!tableDescription.truncate_word_key) {
    await sequelize
      .getQueryInterface()
      .addColumn('n_config', 'truncate_word_key', {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: '',
      });
  }

  // @ts-ignore
  if (!tableDescription.has_transfer) {
    await sequelize.getQueryInterface().addColumn('n_config', 'has_transfer', {
      type: DataTypes.BOOLEAN,
      allowNull: true,
      defaultValue: true,
    });
  }

  // @ts-ignore
  if (!tableDescription.has_replace) {
    await sequelize.getQueryInterface().addColumn('n_config', 'has_replace', {
      type: DataTypes.BOOLEAN,
      allowNull: true,
      defaultValue: true,
    });
  }

  // @ts-ignore
  if (!tableDescription.jinritemai_default_reply_match) {
    await sequelize
      .getQueryInterface()
      .addColumn('n_config', 'jinritemai_default_reply_match', {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: '很高兴为您服务，请问有什么可以帮您？',
      });
  }

  // @ts-ignore
  if (!tableDescription.has_open_ocr) {
    await sequelize.getQueryInterface().addColumn('n_config', 'has_open_ocr', {
      type: DataTypes.BOOLEAN,
      allowNull: true,
      defaultValue: false,
    });
  }

  // @ts-ignore
  if (!tableDescription.has_extract_qt_code) {
    await sequelize
      .getQueryInterface()
      .addColumn('n_config', 'has_extract_qt_code', {
        type: DataTypes.BOOLEAN,
        allowNull: true,
        defaultValue: false,
      });
  }

  // @ts-ignore
  if (!tableDescription.ai_use_mode) {
    await sequelize.getQueryInterface().addColumn('n_config', 'ai_use_mode', {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: 'normal', // lazy, coze, normal 因为旧版本客户大部分是用的 normal
    });
  }

  // @ts-ignore
  if (!tableDescription.coze_bot_id) {
    await sequelize.getQueryInterface().addColumn('n_config', 'coze_bot_id', {
      type: DataTypes.STRING,
      allowNull: true,
    });
  }

  // @ts-ignore
  if (!tableDescription.coze_bot_key) {
    await sequelize.getQueryInterface().addColumn('n_config', 'coze_bot_key', {
      type: DataTypes.STRING,
      allowNull: true,
    });
  }

  // @ts-ignore
  if (!tableDescription.lazy_use_app_id) {
    await sequelize
      .getQueryInterface()
      .addColumn('n_config', 'lazy_use_app_id', {
        type: DataTypes.STRING,
        allowNull: true,
      });
  }

  // @ts-ignore
  if (!tableDescription.lazy_use_open_id) {
    await sequelize
      .getQueryInterface()
      .addColumn('n_config', 'lazy_use_open_id', {
        type: DataTypes.STRING,
        allowNull: true,
      });
  }

  // @ts-ignore
  if (!tableDescription.lazy_token) {
    await sequelize.getQueryInterface().addColumn('n_config', 'lazy_token', {
      type: DataTypes.STRING,
      allowNull: true,
    });
  }

  // @ts-ignore
  if (!tableDescription.chrome_path) {
    await sequelize.getQueryInterface().addColumn('n_config', 'chrome_path', {
      type: DataTypes.STRING,
      allowNull: true,
    });
  }

  // @ts-ignore
  if (!tableDescription.xiaohongshu_eva_path) {
    await sequelize
      .getQueryInterface()
      .addColumn('n_config', 'xiaohongshu_eva_path', {
        type: DataTypes.STRING,
        allowNull: true,
      });
  }

  // @ts-ignore
  if (!tableDescription.has_transfer_reply) {
    await sequelize
      .getQueryInterface()
      .addColumn('n_config', 'has_transfer_reply', {
        type: DataTypes.BOOLEAN,
        allowNull: true,
        defaultValue: false,
      });
  }

  // @ts-ignore
  if (!tableDescription.default_transfer_reply) {
    await sequelize
      .getQueryInterface()
      .addColumn('n_config', 'default_transfer_reply', {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: '已为您转接其他客服',
      });
  }

  // @ts-ignore
  if (!tableDescription.transfer_reply_match) {
    await sequelize
      .getQueryInterface()
      .addColumn('n_config', 'transfer_reply_match', {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: '',
      });
  }

  // @ts-ignore
  if (!tableDescription.auto_follow) {
    await sequelize.getQueryInterface().addColumn('n_config', 'auto_follow', {
      type: DataTypes.BOOLEAN,
      allowNull: true,
      defaultValue: true,
    });
  }

  // @ts-ignore
  if (!tableDescription.has_use_goods_append) {
    await sequelize
      .getQueryInterface()
      .addColumn('n_config', 'has_use_goods_append', {
        type: DataTypes.BOOLEAN,
        allowNull: true,
        defaultValue: false,
      });
  }

  // @ts-ignore
  if (!tableDescription.has_use_chatid) {
    await sequelize
      .getQueryInterface()
      .addColumn('n_config', 'has_use_chatid', {
        type: DataTypes.BOOLEAN,
        allowNull: true,
        defaultValue: false,
      });
  }

  // @ts-ignore
  if (!tableDescription.realtime) {
    await sequelize.getQueryInterface().addColumn('n_config', 'realtime', {
      type: DataTypes.BOOLEAN,
      allowNull: true,
      defaultValue: true,
    });
  }

  // @ts-ignore
  if (!tableDescription.shop_name) {
    await sequelize.getQueryInterface().addColumn('n_config', 'shop_name', {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: '本店',
    });
  }

  // @ts-ignore
  if (!tableDescription.service_name) {
    await sequelize.getQueryInterface().addColumn('n_config', 'service_name', {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: '小客服',
    });
  }
}

export function initConfig(sequelize: Sequelize) {
  Config.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      global: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        allowNull: true,
      },
      active: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        allowNull: true,
      },
      platform: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      platform_id: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      instance_id: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      use_plugin: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        allowNull: true,
      },
      plugin_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      extract_phone: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        allowNull: true,
      },
      extract_product: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        allowNull: true,
      },
      save_path: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      chrome_path: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      xiaohongshu_eva_path: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      reply_speed: {
        type: DataTypes.FLOAT,
        allowNull: true,
      },
      reply_random_speed: {
        type: DataTypes.FLOAT,
        allowNull: true,
      },
      default_reply: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: '当前消息有点多，我稍后再回复你',
      },
      context_count: {
        type: DataTypes.FLOAT,
        allowNull: true,
        defaultValue: 8,
      },
      wait_humans_time: {
        type: DataTypes.FLOAT,
        allowNull: true,
      },
      base_url: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: 'https://api.deepseek.com',
      },
      key: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      llm_type: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: 'deepseek',
      },
      model: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: 'deepseek-flash',
      },
      activation_code: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      version: {
        type: DataTypes.STRING(255),
        defaultValue: '1.0.0',
        allowNull: true,
      },
      has_paused: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        allowNull: true,
      },
      has_keyword_match: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        allowNull: true,
      },
      has_use_gpt: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        allowNull: true,
      },
      has_mouse_close: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        allowNull: true,
      },
      has_esc_close: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        allowNull: true,
      },
      truncate_word_count: {
        type: DataTypes.INTEGER,
        allowNull: true,
        defaultValue: 4000,
      },
      truncate_word_key: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: '',
      },
      has_transfer: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        allowNull: true,
      },
      has_replace: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        allowNull: true,
      },
      jinritemai_default_reply_match: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: '很高兴为您服务，请问有什么可以帮您？',
      },
      realtime: {
        type: DataTypes.BOOLEAN,
        allowNull: true,
        defaultValue: true,
      },
      shop_name: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: '本店',
      },
      service_name: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: '小客服',
      },
      has_open_ocr: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        allowNull: true,
      },
      has_extract_qt_code: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        allowNull: true,
      },
      ai_use_mode: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: 'normal',
      },
      coze_bot_id: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      coze_bot_key: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      lazy_use_app_id: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      lazy_use_open_id: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      lazy_token: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      has_transfer_reply: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        allowNull: true,
      },
      default_transfer_reply: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: '已为您转接其他客服',
      },
      transfer_reply_match: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: '',
      },
      auto_follow: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        allowNull: true,
      },
      has_use_goods_append: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        allowNull: true,
      },
      has_use_chatid: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: 'Config',
      tableName: 'n_config',
      timestamps: false,
    },
  );

  checkAndAddFields(sequelize);
}
