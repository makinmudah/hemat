'use strict';
const { User } = require('../../models');
const AppError = require('../../shared/errors/AppError');
const { decryptText } = require('../../shared/utils/crypto');
const logger = require('../../shared/utils/logger');

const DEFAULT_TIMEOUT = parseInt(process.env.OCR_REQUEST_TIMEOUT_MS || '15000', 10) || 15000;

const OCR_PROMPT = [
  'Extract receipt data and return ONLY strict JSON.',
  'Fields:',
  '{',
  '  "amount": { "value": number|null, "confidence": number },',
  '  "merchant": { "value": string|null, "confidence": number },',
  '  "date": { "value": "YYYY-MM-DD"|null, "confidence": number },',
  '  "lineItems": [',
  '    {',
  '      "name": { "value": string|null, "confidence": number },',
  '      "price": { "value": number|null, "confidence": number },',
  '      "qty": { "value": number|null, "confidence": number }',
  '    }',
  '  ]',
  '}',
  'Confidence is from 0 to 1. Do not include markdown fences.',
].join('\n');

exports.scanReceipt = async (userId, file) => {
  logger.info('OCR scan started', { userId, mimetype: file?.mimetype, size: file?.size });

  const user = await User.findByPk(userId);
  if (!user) throw new AppError('User not found', 404);

  // Resolve user's Gemini key (optional — Groq is used as fallback)
  let geminiApiKey = null;
  if (user.geminiKeyConfigured && user.geminiApiKeyEncrypted) {
    try {
      geminiApiKey = decryptText(user.geminiApiKeyEncrypted);
    } catch (err) {
      logger.error('Failed to decrypt Gemini API key', { userId, message: err.message });
    }
  }

  const hasGroq = !!process.env.GROQ_API_KEY;

  if (!hasGroq && !geminiApiKey) {
    logger.warn('OCR rejected — no provider available', { userId });
    throw new AppError(
      'Receipt scanning is not set up yet. Connect your Gemini API key in Profile → Integrations.',
      400,
      'GEMINI_KEY_NOT_CONFIGURED'
    );
  }

  let parsed;

  // Try Groq first (primary)
  if (hasGroq) {
    try {
      logger.debug('Trying Groq OCR', { model: process.env.GROQ_MODEL || 'meta-llama/llama-4-scout-17b-16e-instruct' });
      parsed = await callGroq(file);
    } catch (err) {
      if (err.name === 'AbortError') {
        logger.warn('Groq OCR timed out', { userId, timeoutMs: DEFAULT_TIMEOUT });
        if (!geminiApiKey) throw new AppError('Scanning took too long. Please try again.', 504, 'OCR_TIMEOUT');
        logger.info('Groq timed out — falling back to Gemini', { userId });
      } else if (err instanceof AppError) {
        if (!geminiApiKey) throw err;
        logger.warn('Groq failed — falling back to Gemini', { userId, code: err.code });
      } else {
        logger.error('Groq OCR unexpected error', { userId, message: err.message, stack: err.stack });
        if (!geminiApiKey) throw new AppError('Something went wrong while scanning. Please try again.', 502, 'OCR_FAILED');
      }
    }
  }

  // Fall back to Gemini if Groq was unavailable or failed
  if (!parsed && geminiApiKey) {
    try {
      logger.debug('Using Gemini OCR fallback', { model: process.env.GEMINI_MODEL || 'gemini-2.0-flash', userId });
      parsed = await callGemini(file, geminiApiKey);
    } catch (err) {
      if (err.name === 'AbortError') {
        logger.warn('Gemini OCR timed out', { userId, timeoutMs: DEFAULT_TIMEOUT });
        throw new AppError('Scanning took too long. Please try again.', 504, 'OCR_TIMEOUT');
      }
      if (err instanceof AppError) throw err;
      logger.error('Gemini OCR failed', { userId, message: err.message, stack: err.stack });
      throw new AppError('Something went wrong while scanning. Please try again.', 502, 'OCR_FAILED');
    }
  }

  if (!parsed) throw new AppError('Something went wrong while scanning. Please try again.', 502, 'OCR_FAILED');

  logger.info('OCR scan complete', { userId });
  return normalizeResult(parsed);
};

// ── Gemini ────────────────────────────────────────────────────────────────────

async function callGemini(file, apiKey) {
  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
  const baseUrl = process.env.GEMINI_API_BASE_URL || 'https://generativelanguage.googleapis.com';
  const endpoint = `${baseUrl}/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const body = {
    contents: [{
      role: 'user',
      parts: [
        { text: OCR_PROMPT },
        { inline_data: { mime_type: file.mimetype, data: file.buffer.toString('base64') } },
      ],
    }],
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errBody = await response.text().catch(() => '(unreadable)');
      logger.error('Gemini API error', { status: response.status, body: errBody });
      if (response.status === 429) {
        throw new AppError('Gemini quota exceeded', 429, 'GEMINI_QUOTA_EXCEEDED');
      }
      throw new AppError('Scanning service is temporarily unavailable. Please try again in a moment.', 502, 'OCR_FAILED');
    }

    const json = await response.json();
    const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new AppError('No data could be extracted from the photo. Please try with better lighting or a clearer image.', 502, 'OCR_FAILED');
    }

    return parseJsonFromText(text);
  } finally {
    clearTimeout(timer);
  }
}

// ── Groq ──────────────────────────────────────────────────────────────────────

async function callGroq(file) {
  const apiKey = process.env.GROQ_API_KEY;
  const model = process.env.GROQ_MODEL || 'meta-llama/llama-4-scout-17b-16e-instruct';
  const dataUrl = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;

  const body = {
    model,
    messages: [{
      role: 'user',
      content: [
        { type: 'text', text: OCR_PROMPT },
        { type: 'image_url', image_url: { url: dataUrl } },
      ],
    }],
    max_tokens: 1000,
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT);

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errBody = await response.text().catch(() => '(unreadable)');
      logger.error('Groq API error', { status: response.status, body: errBody });
      throw new AppError('Scanning service is temporarily unavailable. Please try again in a moment.', 502, 'OCR_FAILED');
    }

    const json = await response.json();
    const text = json?.choices?.[0]?.message?.content;
    if (!text) {
      throw new AppError('No data could be extracted from the photo. Please try with better lighting or a clearer image.', 502, 'OCR_FAILED');
    }

    return parseJsonFromText(text);
  } finally {
    clearTimeout(timer);
  }
}

// ── Shared helpers ────────────────────────────────────────────────────────────

function parseJsonFromText(text) {
  const cleaned = String(text)
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new AppError('We couldn\'t read the receipt data. Please try with a clearer photo.', 502, 'OCR_FAILED');
  }
}

function normalizeResult(raw) {
  const amount = normalizeField(raw?.amount, toNumber(raw?.amount?.value));
  const merchant = normalizeField(raw?.merchant, toStringOrNull(raw?.merchant?.value));
  const date = normalizeField(raw?.date, normalizeDate(raw?.date?.value));

  const lineItems = Array.isArray(raw?.lineItems)
    ? raw.lineItems.map((item) => {
      const nameField = normalizeField(item?.name, toStringOrNull(item?.name?.value));
      const priceField = normalizeField(item?.price, toNumber(item?.price?.value));
      const qtyBase = normalizeField(item?.qty, toNumber(item?.qty?.value));
      const qtyValue = qtyBase.value == null ? 1 : qtyBase.value;
      const qtyUncertain = qtyBase.value == null ? true : qtyBase.isUncertain;
      const unitPriceValue = priceField.value == null ? 0 : priceField.value;
      const unitPriceUncertain = priceField.value == null ? true : priceField.isUncertain;

      return {
        name: { ...nameField },
        qty: { value: qtyValue, confidence: qtyBase.confidence, isUncertain: qtyUncertain },
        unitPrice: { value: unitPriceValue, confidence: priceField.confidence, isUncertain: unitPriceUncertain },
      };
    })
    : [];

  const warnings = [];
  if (amount.isUncertain) warnings.push('Amount needs review');
  if (merchant.isUncertain) warnings.push('Merchant needs review');
  if (date.isUncertain) warnings.push('Date needs review');
  if (lineItems.some((i) => i.name.isUncertain || i.unitPrice.isUncertain || i.qty.isUncertain)) {
    warnings.push('Some line items need review');
  }

  return {
    extracted: {
      amount: amount.value,
      merchant: merchant.value,
      date: date.value,
      lineItems: lineItems.map((item) => ({
        name: item.name.value || '',
        qty: item.qty.value,
        unitPrice: item.unitPrice.value,
      })),
    },
    confidence: { amount, merchant, date, lineItems },
    warnings,
  };
}

function normalizeField(rawField, value) {
  const confidenceRaw = rawField && rawField.confidence != null ? Number(rawField.confidence) : null;
  const confidence = Number.isFinite(confidenceRaw)
    ? Math.max(0, Math.min(1, confidenceRaw))
    : null;
  const isMissing = value == null || value === '';
  const isLowConfidence = confidence != null ? confidence < 0.8 : true;
  return { value: value == null ? null : value, confidence, isUncertain: isMissing || isLowConfidence };
}

function toNumber(value) {
  if (value == null || value === '') return null;
  const normalized = String(value).replace(/[^0-9,.-]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(/,/g, '.');
  const n = Number(normalized);
  return Number.isFinite(n) ? n : null;
}

function toStringOrNull(value) {
  if (value == null) return null;
  const s = String(value).trim();
  return s || null;
}

function normalizeDate(value) {
  if (!value) return null;
  const s = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const d = new Date(s);
  if (!Number.isNaN(d.getTime())) {
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const day = String(d.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  return null;
}
