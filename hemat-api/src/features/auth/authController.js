'use strict';
const jwt = require('jsonwebtoken');
const authService = require('./authService');

const COOKIE_NAME = 'token';
const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in ms
};

/**
 * Called after successful Passport Google callback.
 * req.user is the User model instance set by the Passport strategy.
 */
exports.googleCallback = (req, res) => {
  const token = jwt.sign(
    { id: req.user.id, email: req.user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

  res.cookie(COOKIE_NAME, token, COOKIE_OPTIONS);
  res.redirect(process.env.FRONTEND_URL);
};

/**
 * GET /api/v1/auth/me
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
 * POST /api/v1/auth/logout
 * Clears the JWT cookie. Works even if cookie is missing/expired.
 */
exports.logout = (req, res) => {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: COOKIE_OPTIONS.httpOnly,
    sameSite: COOKIE_OPTIONS.sameSite,
    secure: COOKIE_OPTIONS.secure,
  });
  res.json({ success: true, data: { message: 'Logged out' } });
};
