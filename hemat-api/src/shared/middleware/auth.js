'use strict';
const jwt = require('jsonwebtoken');
const AppError = require('../errors/AppError');

module.exports = function auth(req, res, next) {
  const token = req.cookies?.token;

  if (!token) {
    return next(new AppError('Unauthenticated', 401));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: decoded.id, email: decoded.email };
    next();
  } catch (err) {
    return next(new AppError('Invalid or expired token', 401));
  }
};
