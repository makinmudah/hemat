'use strict';
require('dotenv').config();
const app = require('./app');
const { sequelize } = require('./models');
const logger = require('./shared/utils/logger');

const PORT = process.env.PORT || 3001;

sequelize.authenticate()
  .then(() => {
    logger.info('Database connection established');
    app.listen(PORT, () => {
      logger.info('Server started', { port: PORT, env: process.env.NODE_ENV || 'development' });
    });
  })
  .catch((err) => {
    logger.error('Unable to connect to database', { message: err.message, stack: err.stack });
    process.exit(1);
  });
