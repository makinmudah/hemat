'use strict';
const { Transaction, ReceiptItem, Wallet, Category, sequelize } = require('../../models');
const AppError = require('../../shared/errors/AppError');

exports.findAll = async (userId) => {
  const transactions = await Transaction.findAll({
    where: { userId },
    include: [{ model: ReceiptItem, as: 'items' }],
    order: [
      ['date', 'DESC'],
      ['createdAt', 'DESC'],
    ],
  });
  return transactions.map(toDTO);
};

exports.create = async (userId, { walletId, categoryId, amount, date, notes, items = [] }) => {
  const walletExists = await Wallet.findOne({ where: { id: walletId, userId } });
  if (!walletExists) throw new AppError('Wallet not found', 404);

  const categoryExists = await Category.findOne({ where: { id: categoryId, userId } });
  if (!categoryExists) throw new AppError('Category not found', 404);

  const created = await sequelize.transaction(async (t) => {
    const txn = await Transaction.create(
      {
        userId,
        walletId: parseInt(walletId, 10),
        categoryId: parseInt(categoryId, 10),
        amount: parseFloat(amount),
        date,
        notes: notes || null,
        rating: null,
      },
      { transaction: t }
    );

    if (items.length > 0) {
      await ReceiptItem.bulkCreate(
        items.map((item) => ({
          transactionId: txn.id,
          name: item.name.trim(),
          qty: parseFloat(item.qty),
          unitPrice: parseFloat(item.unitPrice),
        })),
        { transaction: t }
      );
    }

    await Wallet.increment('balance', {
      by: parseFloat(amount),
      where: { id: walletId, userId },
      transaction: t,
    });

    return txn;
  });

  const withItems = await Transaction.findByPk(created.id, {
    include: [{ model: ReceiptItem, as: 'items' }],
  });
  return toDTO(withItems);
};

exports.update = async (userId, transactionId, data) => {
  const txn = await Transaction.findOne({ where: { id: transactionId, userId } });
  if (!txn) throw new AppError('Transaction not found', 404);

  const oldAmount = parseFloat(txn.amount);
  const oldWalletId = txn.walletId;

  const newAmount = data.amount !== undefined ? parseFloat(data.amount) : oldAmount;
  const newWalletId = data.walletId !== undefined ? parseInt(data.walletId, 10) : oldWalletId;

  if (data.walletId !== undefined && newWalletId !== oldWalletId) {
    const walletExists = await Wallet.findOne({ where: { id: newWalletId, userId } });
    if (!walletExists) throw new AppError('Wallet not found', 404);
  }

  if (data.categoryId !== undefined) {
    const categoryExists = await Category.findOne({ where: { id: data.categoryId, userId } });
    if (!categoryExists) throw new AppError('Category not found', 404);
  }

  await sequelize.transaction(async (t) => {
    if (data.walletId !== undefined) txn.walletId = newWalletId;
    if (data.categoryId !== undefined) txn.categoryId = parseInt(data.categoryId, 10);
    if (data.amount !== undefined) txn.amount = newAmount;
    if (data.date !== undefined) txn.date = data.date;
    if (Object.prototype.hasOwnProperty.call(data, 'notes')) txn.notes = data.notes || null;
    await txn.save({ transaction: t });

    if (oldWalletId === newWalletId) {
      const diff = newAmount - oldAmount;
      if (diff !== 0) {
        await Wallet.increment('balance', {
          by: diff,
          where: { id: oldWalletId, userId },
          transaction: t,
        });
      }
    } else {
      await Wallet.increment('balance', {
        by: -oldAmount,
        where: { id: oldWalletId },
        transaction: t,
      });
      await Wallet.increment('balance', {
        by: newAmount,
        where: { id: newWalletId, userId },
        transaction: t,
      });
    }
  });

  const updated = await Transaction.findByPk(txn.id, {
    include: [{ model: ReceiptItem, as: 'items' }],
  });
  return toDTO(updated);
};

exports.updateRating = async (userId, transactionId, rating) => {
  const txn = await Transaction.findOne({ where: { id: transactionId, userId } });
  if (!txn) throw new AppError('Transaction not found', 404);

  txn.rating = rating;
  await txn.save();

  const updated = await Transaction.findByPk(txn.id, {
    include: [{ model: ReceiptItem, as: 'items' }],
  });
  return toDTO(updated);
};

exports.updateItems = async (userId, transactionId, items) => {
  const txn = await Transaction.findOne({ where: { id: transactionId, userId } });
  if (!txn) throw new AppError('Transaction not found', 404);

  const oldAmount = parseFloat(txn.amount);

  const itemsTotal = items.reduce(
    (sum, item) => sum + parseFloat(item.qty) * parseFloat(item.unitPrice),
    0
  );
  const newAmount = oldAmount < 0 ? -itemsTotal : itemsTotal;
  const diff = newAmount - oldAmount;

  await sequelize.transaction(async (t) => {
    await ReceiptItem.destroy({ where: { transactionId: txn.id }, transaction: t });

    if (items.length > 0) {
      await ReceiptItem.bulkCreate(
        items.map((item) => ({
          transactionId: txn.id,
          name: item.name.trim(),
          qty: parseFloat(item.qty),
          unitPrice: parseFloat(item.unitPrice),
        })),
        { transaction: t }
      );
    }

    txn.amount = newAmount;
    await txn.save({ transaction: t });

    if (diff !== 0) {
      await Wallet.increment('balance', {
        by: diff,
        where: { id: txn.walletId, userId },
        transaction: t,
      });
    }
  });

  const updated = await Transaction.findByPk(txn.id, {
    include: [{ model: ReceiptItem, as: 'items' }],
  });
  return toDTO(updated);
};

exports.remove = async (userId, transactionId) => {
  const txn = await Transaction.findOne({ where: { id: transactionId, userId } });
  if (!txn) throw new AppError('Transaction not found', 404);

  const amount = parseFloat(txn.amount);
  const walletId = txn.walletId;

  await sequelize.transaction(async (t) => {
    await Wallet.increment('balance', {
      by: -amount,
      where: { id: walletId, userId },
      transaction: t,
    });
    await txn.destroy({ transaction: t });
  });
};

function toDTO(transaction) {
  return {
    id: transaction.id,
    walletId: transaction.walletId,
    categoryId: transaction.categoryId,
    amount: parseFloat(transaction.amount),
    date: transaction.date,
    notes: transaction.notes,
    rating: transaction.rating,
    createdAt: transaction.createdAt,
    updatedAt: transaction.updatedAt,
    items: (transaction.items || []).map((item) => ({
      id: item.id,
      name: item.name,
      qty: parseFloat(item.qty),
      unitPrice: parseFloat(item.unitPrice),
    })),
  };
}
