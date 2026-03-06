'use strict';
const { Model, DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  class Transaction extends Model {
    static associate(models) {
      Transaction.belongsTo(models.User, {
        foreignKey: 'userId',
        onDelete: 'CASCADE',
      });
      Transaction.belongsTo(models.Wallet, {
        foreignKey: 'walletId',
        onDelete: 'RESTRICT',
      });
      Transaction.belongsTo(models.Category, {
        foreignKey: 'categoryId',
        onDelete: 'RESTRICT',
      });
      Transaction.hasMany(models.ReceiptItem, {
        foreignKey: 'transactionId',
        onDelete: 'CASCADE',
        as: 'items',
      });
    }
  }

  Transaction.init(
    {
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      walletId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      categoryId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      amount: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
      },
      date: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      rating: {
        type: DataTypes.TINYINT,
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: 'Transaction',
      underscored: true,
    }
  );

  return Transaction;
};
