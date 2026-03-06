'use strict';
const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const validate = require('../../shared/middleware/validate');
const walletController = require('./walletController');

// GET /api/v1/wallets — list all wallets for authenticated user
router.get('/', walletController.getAll);

// POST /api/v1/wallets — create a new wallet
router.post(
  '/',
  body('name')
    .notEmpty().withMessage('Name is required')
    .isString().withMessage('Name must be a string'),
  body('balance')
    .notEmpty().withMessage('Balance is required')
    .isNumeric().withMessage('Balance must be a number'),
  validate,
  walletController.create
);

// PUT /api/v1/wallets/:id — update a wallet (partial update supported)
router.put(
  '/:id',
  param('id').isInt({ min: 1 }).withMessage('Invalid wallet ID'),
  body('name').optional().notEmpty().withMessage('Name cannot be empty'),
  body('balance').optional().isNumeric().withMessage('Balance must be a number'),
  body('archived').optional().isBoolean().withMessage('Archived must be a boolean'),
  validate,
  walletController.update
);

// DELETE /api/v1/wallets/:id — delete a wallet
router.delete(
  '/:id',
  param('id').isInt({ min: 1 }).withMessage('Invalid wallet ID'),
  validate,
  walletController.remove
);

module.exports = router;
