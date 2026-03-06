'use strict';
const { Model, DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  class User extends Model {
    static associate(models) {
      User.hasMany(models.Wallet, { foreignKey: 'userId', onDelete: 'CASCADE' });
      User.hasMany(models.Category, { foreignKey: 'userId', onDelete: 'CASCADE' });
      User.hasMany(models.Transaction, { foreignKey: 'userId', onDelete: 'CASCADE' });
    }
  }

  User.init(
    {
      googleId: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
      email: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      displayName: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      avatar: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      currencyPref: {
        type: DataTypes.STRING(10),
        allowNull: false,
        defaultValue: 'IDR',
      },
      theme: {
        type: DataTypes.ENUM('light', 'dark'),
        allowNull: false,
        defaultValue: 'light',
      },
      notificationPrefs: {
        type: DataTypes.JSON,
        allowNull: true,
      },
      geminiApiKeyEncrypted: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      geminiKeyConfigured: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      geminiKeyUpdatedAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: 'User',
      underscored: true, // REQUIRED: maps camelCase fields → snake_case columns (PM3 enforcement)
    }
  );

  return User;
};
