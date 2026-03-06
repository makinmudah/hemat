"use strict";
require('dotenv').config();
const Sequelize = require('sequelize');

const env = process.env.NODE_ENV || 'development';
const config = require('../config/database')[env];

let sequelize = new Sequelize(
  config.database,
  config.username,
  config.password,
  config
);

const db = {};

// ── Register all models ───────────────────────────────────────────────────────
const User = require('../features/auth/User')(sequelize, Sequelize.DataTypes);
db.User = User;

const Wallet = require('../features/wallets/Wallet')(sequelize, Sequelize.DataTypes);
db.Wallet = Wallet;

const Category = require('../features/categories/Category')(sequelize, Sequelize.DataTypes);
db.Category = Category;

const Transaction = require('../features/transactions/Transaction')(sequelize, Sequelize.DataTypes);
db.Transaction = Transaction;

const ReceiptItem = require('../features/transactions/ReceiptItem')(sequelize, Sequelize.DataTypes);
db.ReceiptItem = ReceiptItem;

// Run associations (each model's static associate() method, if defined)
Object.values(db).forEach((model) => {
  if (model.associate) {
    model.associate(db);
  }
});

db.sequelize = sequelize;
db.Sequelize = Sequelize;

module.exports = db;
