const errorHandler = (err, req, res, next) => {
  console.error("Error:", err);

  // Validation errors
  if (err.isJoi || err.details) {
    return res.status(400).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: err.message || "Validation failed",
        details: err.details || []
      }
    });
  }

  // Authentication errors
  if (err.code === "UNAUTHORIZED" || err.message === "Unauthorized") {
    return res.status(401).json({
      success: false,
      error: {
        code: "UNAUTHORIZED",
        message: "Authentication required"
      }
    });
  }

  // Authorization errors
  if (err.code === "FORBIDDEN" || err.message === "Forbidden") {
    return res.status(403).json({
      success: false,
      error: {
        code: "FORBIDDEN",
        message: "Insufficient permissions"
      }
    });
  }

  // Conflict errors
  if (err.code === "CONFLICT") {
    return res.status(409).json({
      success: false,
      error: {
        code: "CONFLICT",
        message: err.message,
        conflict: err.conflict || {}
      }
    });
  }

  // Not found errors
  if (err.code === "NOT_FOUND") {
    return res.status(404).json({
      success: false,
      error: {
        code: "NOT_FOUND",
        message: err.message || "Resource not found"
      }
    });
  }

  // Default server error
  res.status(err.status || 500).json({
    success: false,
    error: {
      code: "SERVER_ERROR",
      message: process.env.NODE_ENV === "production" 
        ? "Internal server error" 
        : err.message
    }
  });
};

module.exports = errorHandler;
