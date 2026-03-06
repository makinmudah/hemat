'use strict';
const jwt = require('jsonwebtoken');
const authService = require('./authService');

const COOKIE_NAME = 'token';

// Parse JWT_EXPIRES_IN (e.g. "7d", "24h") into milliseconds for the cookie maxAge.
// Cookie and JWT expiry must be kept in sync so the browser discards the cookie
// at the same time the token becomes invalid.
function parseExpiresInMs(expiresIn = '7d') {
  const units = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };
  const match = String(expiresIn).match(/^(\d+)([smhd])$/);
  if (!match) return 7 * 24 * 60 * 60 * 1000; // fallback 7d
  return parseInt(match[1], 10) * units[match[2]];
}

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  maxAge: parseExpiresInMs(process.env.JWT_EXPIRES_IN),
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
