'use strict';
const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const validate = require('../../shared/middleware/validate');
const profileController = require('./profileController');

// GET /api/v1/profile
router.get('/', profileController.getProfile);

// PUT /api/v1/profile
router.put(
  '/',
  body('displayName')
    .optional()
    .notEmpty().withMessage('Display name cannot be empty')
    .isString().withMessage('Display name must be a string'),
  body('avatar')
    .optional()
    .isString().withMessage('Avatar must be a string'),
  body('currencyPref')
    .optional()
    .isString().withMessage('Currency preference must be a string'),
  body('theme')
    .optional()
    .isIn(['light', 'dark']).withMessage('Invalid theme value'),
  body('notificationPrefs')
    .optional()
    .isObject().withMessage('Notification preferences must be an object'),
  validate,
  profileController.updateProfile
);

module.exports = router;
