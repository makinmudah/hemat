'use strict';
const { User } = require('../../models');
const AppError = require('../../shared/errors/AppError');

/**
 * Fetches the full user record for the /auth/me endpoint.
 * The JWT only contains { id, email } — displayName is fetched fresh from DB.
 */
exports.getMe = async (userId) => {
  const user = await User.findByPk(userId, {
    attributes: ['id', 'email', 'displayName'],
  });
  if (!user) throw new AppError('User not found', 404);
  return user;
};
