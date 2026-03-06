'use strict';
const express = require('express');
const router = express.Router();
const passport = require('passport');
const auth = require('../../shared/middleware/auth');
const authController = require('./authController');

// Step 1: Redirect user to Google for authentication
router.get(
  '/google',
  passport.authenticate('google', {
    scope: ['profile', 'email'],
    session: false,
  })
);

// Step 2: Google redirects back here after user authenticates
router.get('/google/callback', (req, res, next) => {
  passport.authenticate('google', { session: false }, (err, user) => {
    if (err || !user) {
      // API clients: return JSON error
      if (req.accepts('json') && !req.accepts('html')) {
        return res.status(401).json({
          success: false,
          error: 'Authentication failed',
        });
      }
      // Browser clients: redirect with error param
      return res.redirect(`${process.env.FRONTEND_URL}?error=auth_failed`);
    }

    req.user = user;
    next();
  })(req, res, next);
}, authController.googleCallback);

// GET /api/v1/auth/me — requires valid JWT (applied at route level, not global)
router.get('/me', auth, authController.me);

// POST /api/v1/auth/logout — public (clears cookie regardless of JWT validity)
router.post('/logout', authController.logout);

module.exports = router;
