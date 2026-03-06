'use strict';
const crypto = require('crypto');

const ALGO = 'aes-256-gcm';

// Fail fast at startup — do not wait for first user request
if (!process.env.GEMINI_KEY_ENCRYPTION_SECRET) {
  throw new Error('GEMINI_KEY_ENCRYPTION_SECRET environment variable is required but not set.');
}

function getKey() {
  return crypto.createHash('sha256').update(process.env.GEMINI_KEY_ENCRYPTION_SECRET).digest();
}

function encryptText(plain) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGO, getKey(), iv);
  const encrypted = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
}

function decryptText(payload) {
  if (!payload) return null;
  const [ivB64, tagB64, dataB64] = String(payload).split(':');
  if (!ivB64 || !tagB64 || !dataB64) {
    throw new Error('Invalid encrypted payload format');
  }
  const decipher = crypto.createDecipheriv(ALGO, getKey(), Buffer.from(ivB64, 'base64'));
  decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataB64, 'base64')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

// Aliases used by profileService and receiptService
const encryptKey = encryptText;
const decryptKey = decryptText;

module.exports = {
  encryptText,
  decryptText,
  encryptKey,
  decryptKey,
};
