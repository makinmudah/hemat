'use strict';
const AppError = require('../errors/AppError');
const logger = require('../utils/logger');

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      success: false,
      error: 'Image file is too large',
      code: 'FILE_TOO_LARGE',
    });
  }

  if (err instanceof AppError) {
    return res.status(err.status).json({
      success: false,
      error: err.message,
      ...(err.code ? { code: err.code } : {}),
    });
  }
  logger.error('Unhandled error', { message: err.message, stack: err.stack });
  return res.status(500).json({ success: false, error: 'Internal server error' });
}

module.exports = errorHandler;
