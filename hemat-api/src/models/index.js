'use strict';
require('dotenv').config();
const Sequelize = require('sequelize');

const env = process.env.NODE_ENV || 'development';
const config = require('../config/database')[env];

const sequelize = new Sequelize(
  config.database,
  config.username,
  config.password,
  config
);

const db = {};

// ── Register all models (add each new model here as features are implemented) ──
const User = require('../features/auth/User')(sequelize, Sequelize.DataTypes);
db[User.name] = User; // key: 'User'

// Story 11.1: const Wallet = require('../features/wallets/Wallet')(sequelize, Sequelize.DataTypes);
// Story 12.1: const Category = require('../features/categories/Category')(sequelize, Sequelize.DataTypes);
// Story 13.1: const Transaction = require('../features/transactions/Transaction')(sequelize, Sequelize.DataTypes);
// Story 13.1: const ReceiptItem = require('../features/transactions/ReceiptItem')(sequelize, Sequelize.DataTypes);

// ── Run associations (each model's static associate() method) ──────────────────
Object.values(db).forEach((model) => {
  if (model.associate) {
    model.associate(db);
  }
});

db.sequelize = sequelize;
db.Sequelize = Sequelize;

module.exports = db;
