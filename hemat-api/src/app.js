'use strict';
require('./config/passport'); // Initialize passport strategy (must be before routes)
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const passport = require('passport');
const errorHandler = require('./shared/middleware/errorHandler');

const app = express();

app.set('trust proxy', 1); // Trust first proxy (nginx) for X-Forwarded-Proto, secure cookies
app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use(passport.initialize()); // Required: initializes passport (no sessions)

// Health check — unauthenticated, outside /api/v1
app.get('/health', (req, res) => {
  res.json({ success: true, data: { status: 'ok' } });
});

// API v1 — all routes; JWT guard is enforced inside routes/index.js
app.use('/api/v1', require('./routes'));

// Global error handler — must be last middleware
app.use(errorHandler);

module.exports = app;
