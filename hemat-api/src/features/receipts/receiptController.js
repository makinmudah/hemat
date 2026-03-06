'use strict';
const receiptService = require('./receiptService');

exports.scan = async (req, res, next) => {
  try {
    const data = await receiptService.scanReceipt(req.user.id, req.file);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
};
