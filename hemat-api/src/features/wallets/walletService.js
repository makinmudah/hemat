'use strict';
const { Wallet } = require('../../models');
const AppError = require('../../shared/errors/AppError');

/**
 * Returns all wallets for the given user.
 * Note: balance is parsed from DECIMAL string to float (mysql2 quirk).
 */
exports.findAll = async (userId) => {
  const wallets = await Wallet.findAll({
    where: { userId },
    attributes: ['id', 'name', 'balance', 'archived'],
    order: [['createdAt', 'ASC']],
  });
  return wallets.map(toDTO);
};

/**
 * Creates a new wallet for the user.
 */
exports.create = async (userId, { name, balance }) => {
  const wallet = await Wallet.create({
    userId,
    name: name.trim(),
    balance: parseFloat(balance),
  });
  return toDTO(wallet);
};

/**
 * Updates an existing wallet. Only the authenticated user's wallet
 * can be updated — throws AppError 404 if not found or wrong user.
 * Accepts partial updates (any combination of name, balance, archived).
 */
exports.update = async (userId, walletId, data) => {
  const wallet = await Wallet.findOne({
    where: { id: walletId, userId },
  });
  if (!wallet) throw new AppError('Wallet not found', 404);

  const { name, balance, archived } = data;
  if (name !== undefined) wallet.name = name.trim();
  if (balance !== undefined) wallet.balance = parseFloat(balance);
  if (archived !== undefined) wallet.archived = Boolean(archived);

  await wallet.save();
  return toDTO(wallet);
};

/**
 * Deletes a wallet. Throws AppError 404 if not found or wrong user.
 */
exports.remove = async (userId, walletId) => {
  const wallet = await Wallet.findOne({
    where: { id: walletId, userId },
  });
  if (!wallet) throw new AppError('Wallet not found', 404);
  await wallet.destroy();
};

/**
 * DTO mapper — converts Sequelize instance to plain API response object.
 * Parses DECIMAL balance to float (mysql2 returns DECIMAL as a string).
 */
function toDTO(wallet) {
  return {
    id: wallet.id,
    name: wallet.name,
    balance: parseFloat(wallet.balance),
    archived: wallet.archived,
  };
}
