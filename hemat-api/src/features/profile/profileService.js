'use strict';
const { User } = require('../../models');
const AppError = require('../../shared/errors/AppError');

exports.getProfile = async (userId) => {
  const user = await User.findByPk(userId);
  if (!user) throw new AppError('User not found', 404);
  return toDTO(user);
};

exports.updateProfile = async (userId, data) => {
  const user = await User.findByPk(userId);
  if (!user) throw new AppError('User not found', 404);

  if (data.displayName !== undefined) user.displayName = data.displayName.trim();
  if (data.avatar !== undefined) user.avatar = data.avatar;
  if (data.currencyPref !== undefined) user.currencyPref = data.currencyPref;
  if (data.theme !== undefined) user.theme = data.theme;
  if (data.notificationPrefs !== undefined) user.notificationPrefs = data.notificationPrefs;

  await user.save();
  return toDTO(user);
};

function toDTO(user) {
  return {
    displayName: user.displayName,
    avatar: user.avatar,
    currencyPref: user.currencyPref,
    theme: user.theme,
    notificationPrefs: user.notificationPrefs,
  };
}
