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
  body('geminiApiKey')
    .optional({ nullable: true })
    .isString().withMessage('Gemini API key must be a string')
    .isLength({ min: 16 }).withMessage('Gemini API key is too short'),
  body('clearGeminiApiKey')
    .optional()
    .isBoolean().withMessage('clearGeminiApiKey must be a boolean'),
  validate,
  profileController.updateProfile
);

module.exports = router;
