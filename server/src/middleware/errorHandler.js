function errorHandler(err, req, res, next) {
  if (err.name === "ValidationError") {
    const errors = {};
    for (const [field, detail] of Object.entries(err.errors)) {
      errors[field] = detail.message;
    }
    return res.status(400).json({
      success: false,
      message: "Validation failed.",
      errors,
    });
  }

  if (err.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: `Invalid ${err.path}: ${err.value}.`,
    });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0];
    return res.status(409).json({
      success: false,
      message: field
        ? `Duplicate value for ${field}.`
        : "Duplicate key error.",
    });
  }

  const statusCode = err.statusCode || err.status;
  if (statusCode && statusCode >= 400 && statusCode < 500) {
    return res.status(statusCode).json({
      success: false,
      message: err.message,
    });
  }

  console.error(err.stack || err);
  return res.status(500).json({
    success: false,
    message: "Internal server error.",
  });
}

module.exports = errorHandler;
