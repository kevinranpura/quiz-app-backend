/**
 * notFound — 404 handler for undefined routes.
 * Place BEFORE errorHandler in the middleware stack.
 */
const notFound = (req, res, next) => {
  const error = new Error(`Not Found — ${req.originalUrl}`);
  res.status(404);
  next(error);
};

/**
 * errorHandler — centralised error response middleware.
 * Returns JSON with message and (in development) stack trace.
 */
const errorHandler = (err, req, res, next) => {
  // If status was already set (e.g. 401, 403, 409) keep it, otherwise 500
  const statusCode = res.statusCode !== 200 ? res.statusCode : 500;

  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal Server Error',
    // Expose stack only outside production
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
  });
};

module.exports = { notFound, errorHandler };
