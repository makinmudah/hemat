const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const errorHandler = require('./shared/middleware/errorHandler');

const app = express();

app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true }));
app.use(express.json());
app.use(cookieParser());

// Health check (unauthenticated)
app.get('/health', (req, res) => {
  res.json({ success: true, data: { status: 'ok' } });
});

// API v1 router (to be expanded in subsequent stories)
// app.use('/api/v1', require('./routes'));

app.use(errorHandler);

module.exports = app;
