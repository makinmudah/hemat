'use strict';
const jwt = require('jsonwebtoken');
const authService = require('./authService');

exports.googleCallback = (req, res) => {
  if (!req.user) {
    return res.redirect(`${process.env.FRONTEND_URL}?error=auth_failed`);
  }
  const token = jwt.sign(
    { id: req.user.id, email: req.user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
  res.redirect(`${process.env.FRONTEND_URL}?token=${token}`);
};

/**
 * GET /auth/me
 * Requires JWT middleware applied at route level.
 * Returns the authenticated user's profile data.
 */
exports.me = async (req, res, next) => {
  try {
    const user = await authService.getMe(req.user.id);
    res.json({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /auth/logout
 * Client-side logout clears the token from localStorage.
 * This endpoint exists for API surface consistency.
 */
exports.logout = (req, res) => {
  res.json({ success: true, data: { message: 'Logged out' } });
};
