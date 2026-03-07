'use strict';
const express = require('express');
const router = express.Router();
const auth = require('../shared/middleware/auth');
const authRouter = require('../features/auth/authRouter');

// ── Public routes (NO JWT guard) ──────────────────────────────────────────────
router.use('/auth', authRouter);

// ── JWT guard: all routes below require valid Bearer token ────────────────────
router.use(auth);

// ── Protected feature routers ─────────────────────────────────────────────────
router.use('/wallets', require('../features/wallets/walletRouter'));
router.use('/categories', require('../features/categories/categoryRouter'));
router.use('/transactions', require('../features/transactions/transactionRouter'));
router.use('/profile', require('../features/profile/profileRouter'));
router.use('/receipts', require('../features/receipts/receiptRouter'));

module.exports = router;
