'use strict';
require('./config/passport'); // Initialize passport strategy (must be before routes)
const express = require('express');
const cors = require('cors');
const passport = require('passport');
const errorHandler = require('./shared/middleware/errorHandler');

const app = express();

app.set('trust proxy', 1); // Trust first proxy (nginx) for X-Forwarded-Proto, real client IP
app.use(cors({ origin: process.env.FRONTEND_URL }));
app.use(express.json());
app.use(passport.initialize()); // Required: initializes passport (no sessions)

// Health check — unauthenticated
app.get('/health', (req, res) => {
  res.json({ success: true, data: { status: 'ok' } });
});

// All routes; JWT guard is enforced inside routes/index.js
app.use('/', require('./routes'));

// Global error handler — must be last middleware
app.use(errorHandler);

module.exports = app;
