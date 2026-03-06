'use strict';
const path = require('path');
const winston = require('winston');
const { combine, timestamp, json, colorize, printf } = winston.format;

const level = process.env.LOG_LEVEL ||
  (process.env.NODE_ENV === 'production' ? 'info' : 'debug');

const isProd = process.env.NODE_ENV === 'production';

const devConsoleFormat = combine(
  colorize(),
  timestamp({ format: 'HH:mm:ss' }),
  printf(({ level, message, timestamp, ...meta }) => {
    const metaStr = Object.keys(meta).length ? ' ' + JSON.stringify(meta) : '';
    return `${timestamp} ${level}: ${message}${metaStr}`;
  })
);

const fileFormat = combine(timestamp(), json());

const logsDir = path.join(__dirname, '..', '..', '..', 'logs');

const logger = winston.createLogger({
  level,
  transports: [
    new winston.transports.Console({
      format: isProd ? fileFormat : devConsoleFormat,
    }),
    new winston.transports.File({
      filename: path.join(logsDir, 'error.log'),
      level: 'error',
      format: fileFormat,
    }),
    new winston.transports.File({
      filename: path.join(logsDir, 'app.log'),
      format: fileFormat,
    }),
  ],
});

module.exports = logger;
