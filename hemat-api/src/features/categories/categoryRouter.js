'use strict';
const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const validate = require('../../shared/middleware/validate');
const categoryController = require('./categoryController');

// GET /api/v1/categories
router.get('/', categoryController.getAll);

// POST /api/v1/categories
router.post(
  '/',
  body('name')
    .notEmpty().withMessage('Name is required')
    .isString().withMessage('Name must be a string'),
  body('type')
    .notEmpty().withMessage('Type is required')
    .isIn(['income', 'expense']).withMessage('Type must be income or expense'),
  body('budget')
    .optional({ nullable: true })
    .isNumeric().withMessage('Budget must be a number'),
  validate,
  categoryController.create
);

// PUT /api/v1/categories/:id
router.put(
  '/:id',
  param('id').isInt({ min: 1 }).withMessage('Invalid category ID'),
  body('name').optional().notEmpty().withMessage('Name cannot be empty'),
  body('type')
    .optional()
    .isIn(['income', 'expense']).withMessage('Type must be income or expense'),
  body('budget')
    .optional({ nullable: true })
    .custom((value) => value === null || !isNaN(parseFloat(value)))
    .withMessage('Budget must be a number or null'),
  validate,
  categoryController.update
);

// DELETE /api/v1/categories/:id
router.delete(
  '/:id',
  param('id').isInt({ min: 1 }).withMessage('Invalid category ID'),
  validate,
  categoryController.remove
);

module.exports = router;
