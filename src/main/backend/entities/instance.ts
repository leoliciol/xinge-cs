import { DataTypes, Model, Sequelize } from 'sequelize';

export class Instance extends Model {
  declare id: number; // instance_id

  declare app_id: string;

  declare created_at: Date;

  declare trigger_count: string;

  declare is_paused: boolean;
}

export type InstanceType = Pick<
  Instance,
  'app_id' | 'created_at' | 'trigger_count' | 'is_paused'
>;

export async function checkAndAddFields(sequelize: Sequelize) {
  const tableDescription = await Instance.describe();

  // @ts-ignore
  if (!tableDescription.is_paused) {
    await sequelize.getQueryInterface().addColumn('instance', 'is_paused', {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    });
  }

  // @ts-ignore
  if (!tableDescription.trigger_count) {
    await sequelize.getQueryInterface().addColumn('instance', 'trigger_count', {
      type: DataTypes.INTEGER,
      allowNull: true,
    });
  }
}

export function initInstance(sequelize: Sequelize) {
  Instance.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      app_id: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      created_at: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      trigger_count: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      is_paused: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
    },
    {
      sequelize,
      modelName: 'Instance',
      tableName: 'instance',
      timestamps: false,
    },
  );

  checkAndAddFields(sequelize);
}
