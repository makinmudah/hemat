'use strict';
const { sequelize, Wallet, Category } = require('../../models');
const logger = require('../utils/logger');

const DEFAULT_WALLETS = [
  { name: 'Cash',     balance: 0 },
  { name: 'Bank',     balance: 0 },
  { name: 'E-wallet', balance: 0 },
];

const DEFAULT_CATEGORIES = [
  { name: 'Food & Drink',     type: 'expense' },
  { name: 'Transport',        type: 'expense' },
  { name: 'Shopping',         type: 'expense' },
  { name: 'Bills & Utilities',type: 'expense' },
  { name: 'Health',           type: 'expense' },
  { name: 'Entertainment',    type: 'expense' },
  { name: 'Education',        type: 'expense' },
  { name: 'Other Expense',    type: 'expense' },
  { name: 'Salary',           type: 'income' },
  { name: 'Freelance',        type: 'income' },
  { name: 'Business',         type: 'income' },
  { name: 'Investment',       type: 'income' },
  { name: 'Other Income',     type: 'income' },
];

/**
 * Seeds default wallets and categories for a newly registered user.
 * Called once per user on first Google OAuth login.
 * Errors are logged but never rethrown — seed failure must not block login.
 */
exports.seedNewUser = async (userId) => {
  try {
    await sequelize.transaction(async (t) => {
      await Wallet.bulkCreate(
        DEFAULT_WALLETS.map((w) => ({ ...w, userId })),
        { ignoreDuplicates: true, transaction: t }
      );
      await Category.bulkCreate(
        DEFAULT_CATEGORIES.map((c) => ({ ...c, userId, budget: null })),
        { ignoreDuplicates: true, transaction: t }
      );
    });
  } catch (err) {
    logger.error('Failed to seed default data for new user', { userId, message: err.message });
  }
};
