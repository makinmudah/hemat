class AppError extends Error {
  constructor(message, status = 500, code = null) {
    super(message);
    this.status = status;
    this.name = 'AppError';
    this.code = code;
  }
}

module.exports = AppError;
