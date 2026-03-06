'use strict';
const categoryService = require('./categoryService');

exports.getAll = async (req, res, next) => {
  try {
    const categories = await categoryService.findAll(req.user.id);
    res.json({ success: true, data: categories });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const category = await categoryService.create(req.user.id, req.body);
    res.status(201).json({ success: true, data: category });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const category = await categoryService.update(
      req.user.id,
      parseInt(req.params.id, 10),
      req.body
    );
    res.json({ success: true, data: category });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    await categoryService.remove(req.user.id, parseInt(req.params.id, 10));
    res.json({ success: true, data: { message: 'Category deleted' } });
  } catch (err) {
    next(err);
  }
};
