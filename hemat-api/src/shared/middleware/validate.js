'use strict';
const { validationResult } = require('express-validator');
const AppError = require('../errors/AppError');

/**
 * Express middleware that reads express-validator results and converts
 * the first error into an AppError(message, 400), which the global
 * errorHandler then formats as { success: false, error: '<message>' }.
 *
 * Usage: place after express-validator chain rules, before the controller.
 *   router.post('/', body('name').notEmpty(), validate, controller.create);
 */
module.exports = function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return next(new AppError(errors.array()[0].msg, 400));
  }
  next();
};
