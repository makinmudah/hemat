'use strict';
const { Model, DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  class ReceiptItem extends Model {
    static associate(models) {
      ReceiptItem.belongsTo(models.Transaction, {
        foreignKey: 'transactionId',
        onDelete: 'CASCADE',
      });
    }
  }

  ReceiptItem.init(
    {
      transactionId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      qty: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 1,
      },
      unitPrice: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
      },
    },
    {
      sequelize,
      modelName: 'ReceiptItem',
      underscored: true,
    }
  );

  return ReceiptItem;
};
