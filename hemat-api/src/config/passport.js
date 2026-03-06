'use strict';
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const { User } = require('../models');

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: process.env.GOOGLE_CALLBACK_URL,
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          const [user, created] = await User.findOrCreate({
            where: { googleId: profile.id },
            defaults: {
              email: profile.emails?.[0]?.value || `${profile.id}@google-noemail`,
              displayName: profile.displayName,
              avatar: profile.photos?.[0]?.value || null,
            },
          });
          if (!created) {
            await user.update({
              avatar: profile.photos?.[0]?.value || user.avatar,
            });
          }
          return done(null, user);
        } catch (err) {
          return done(err);
        }
      }
    )
  );
} else {
  console.warn('[passport] GOOGLE_CLIENT_ID/SECRET not set — Google OAuth disabled. Set credentials in .env to enable.');
}

// No serializeUser/deserializeUser needed — we use stateless JWT, not sessions
module.exports = passport;
