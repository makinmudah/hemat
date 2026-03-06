'use strict';
const { Model, DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  class Wallet extends Model {
    static associate(models) {
      Wallet.belongsTo(models.User, {
        foreignKey: 'userId',
        onDelete: 'CASCADE',
      });
      Wallet.hasMany(models.Transaction, { foreignKey: 'walletId' });
    }
  }

  Wallet.init(
    {
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      balance: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
      },
      archived: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
    },
    {
      sequelize,
      modelName: 'Wallet',
      underscored: true, // REQUIRED: userId → user_id, createdAt → created_at (PM3 enforcement)
    }
  );

  return Wallet;
};
