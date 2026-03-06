'use strict';
const transactionService = require('./transactionService');

exports.getAll = async (req, res, next) => {
  try {
    const transactions = await transactionService.findAll(req.user.id);
    res.json({ success: true, data: transactions });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const transaction = await transactionService.create(req.user.id, req.body);
    res.status(201).json({ success: true, data: transaction });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const transaction = await transactionService.update(
      req.user.id,
      parseInt(req.params.id, 10),
      req.body
    );
    res.json({ success: true, data: transaction });
  } catch (err) {
    next(err);
  }
};

exports.updateRating = async (req, res, next) => {
  try {
    const transaction = await transactionService.updateRating(
      req.user.id,
      parseInt(req.params.id, 10),
      req.body.rating
    );
    res.json({ success: true, data: transaction });
  } catch (err) {
    next(err);
  }
};

exports.updateItems = async (req, res, next) => {
  try {
    const transaction = await transactionService.updateItems(
      req.user.id,
      parseInt(req.params.id, 10),
      req.body.items
    );
    res.json({ success: true, data: transaction });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    await transactionService.remove(req.user.id, parseInt(req.params.id, 10));
    res.json({ success: true, data: { message: 'Transaction deleted' } });
  } catch (err) {
    next(err);
  }
};
