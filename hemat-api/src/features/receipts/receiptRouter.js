'use strict';
const express = require('express');
const multer = require('multer');
const receiptController = require('./receiptController');
const AppError = require('../../shared/errors/AppError');

const router = express.Router();

const maxBytes = (parseInt(process.env.OCR_MAX_IMAGE_SIZE_MB || '8', 10) || 8) * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxBytes },
});

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']);

function validateImage(req, res, next) {
  const file = req.file;
  if (!file) {
    return next(new AppError('Image file is required', 400, 'UNSUPPORTED_IMAGE'));
  }
  if (!ALLOWED_MIME.has(file.mimetype)) {
    return next(new AppError('Unsupported image type', 400, 'UNSUPPORTED_IMAGE'));
  }
  next();
}

router.post('/scan', upload.single('image'), validateImage, receiptController.scan);

module.exports = router;
