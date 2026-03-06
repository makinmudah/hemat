'use strict';
const walletService = require('./walletService');

exports.getAll = async (req, res, next) => {
  try {
    const wallets = await walletService.findAll(req.user.id);
    res.json({ success: true, data: wallets });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const wallet = await walletService.create(req.user.id, req.body);
    res.status(201).json({ success: true, data: wallet });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const wallet = await walletService.update(
      req.user.id,
      parseInt(req.params.id, 10),
      req.body
    );
    res.json({ success: true, data: wallet });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    await walletService.remove(req.user.id, parseInt(req.params.id, 10));
    res.json({ success: true, data: { message: 'Wallet deleted' } });
  } catch (err) {
    next(err);
  }
};
