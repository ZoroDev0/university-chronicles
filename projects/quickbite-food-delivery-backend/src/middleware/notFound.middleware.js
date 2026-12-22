const { errorResponse } = require('../utils/response');

const notFound = (req, res, next) => {
  return errorResponse(res, 404, `Route not found: ${req.method} ${req.originalUrl}`);
};

module.exports = notFound;
