'use strict';
const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const validate = require('../../shared/middleware/validate');
const transactionController = require('./transactionController');

// GET /api/v1/transactions
router.get('/', transactionController.getAll);

// POST /api/v1/transactions
router.post(
  '/',
  body('walletId')
    .notEmpty().withMessage('Wallet ID is required')
    .isInt({ min: 1 }).withMessage('Wallet ID must be a positive integer'),
  body('categoryId')
    .notEmpty().withMessage('Category ID is required')
    .isInt({ min: 1 }).withMessage('Category ID must be a positive integer'),
  body('amount')
    .notEmpty().withMessage('Amount is required')
    .isNumeric().withMessage('Amount must be a number'),
  body('date')
    .notEmpty().withMessage('Date is required')
    .isISO8601({ strict: true }).withMessage('Date must be a valid date (YYYY-MM-DD)')
    .custom((value) => /^\d{4}-\d{2}-\d{2}$/.test(value))
    .withMessage('Date must be in YYYY-MM-DD format'),
  body('notes')
    .optional({ nullable: true })
    .isString().withMessage('Notes must be a string'),
  body('items')
    .optional()
    .isArray().withMessage('Items must be an array'),
  body('items.*.name')
    .if(body('items').exists().isArray({ min: 1 }))
    .notEmpty().withMessage('Item name is required'),
  body('items.*.qty')
    .if(body('items').exists().isArray({ min: 1 }))
    .isNumeric().withMessage('Item qty must be a number'),
  body('items.*.unitPrice')
    .if(body('items').exists().isArray({ min: 1 }))
    .isNumeric().withMessage('Item unit price must be a number'),
  validate,
  transactionController.create
);

// PUT /api/v1/transactions/:id
router.put(
  '/:id',
  param('id').isInt({ min: 1 }).withMessage('Invalid transaction ID'),
  body('walletId')
    .optional()
    .isInt({ min: 1 }).withMessage('Wallet ID must be a positive integer'),
  body('categoryId')
    .optional()
    .isInt({ min: 1 }).withMessage('Category ID must be a positive integer'),
  body('amount')
    .optional()
    .isNumeric().withMessage('Amount must be a number'),
  body('date')
    .optional()
    .isISO8601({ strict: true })
    .custom((value) => /^\d{4}-\d{2}-\d{2}$/.test(value))
    .withMessage('Date must be in YYYY-MM-DD format'),
  body('notes')
    .optional({ nullable: true })
    .isString().withMessage('Notes must be a string'),
  validate,
  transactionController.update
);

// PATCH /api/v1/transactions/:id/rating
router.patch(
  '/:id/rating',
  param('id').isInt({ min: 1 }).withMessage('Invalid transaction ID'),
  body('rating')
    .notEmpty().withMessage('Rating is required')
    .isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  validate,
  transactionController.updateRating
);

// PUT /api/v1/transactions/:id/items
router.put(
  '/:id/items',
  param('id').isInt({ min: 1 }).withMessage('Invalid transaction ID'),
  body('items')
    .isArray().withMessage('Items must be an array'),
  body('items.*.name')
    .if(body('items').exists().isArray({ min: 1 }))
    .notEmpty().withMessage('Item name is required'),
  body('items.*.qty')
    .if(body('items').exists().isArray({ min: 1 }))
    .isNumeric().withMessage('Item qty must be a number'),
  body('items.*.unitPrice')
    .if(body('items').exists().isArray({ min: 1 }))
    .isNumeric().withMessage('Item unit price must be a number'),
  validate,
  transactionController.updateItems
);

// DELETE /api/v1/transactions/:id
router.delete(
  '/:id',
  param('id').isInt({ min: 1 }).withMessage('Invalid transaction ID'),
  validate,
  transactionController.remove
);

module.exports = router;
