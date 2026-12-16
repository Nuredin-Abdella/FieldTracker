const errorHandler = (err, req, res, _next) => {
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
        message: err.message && err.message !== "Unauthorized" ? err.message : "Authentication required"
      }
    });
  }

  // Authorization / Account Status errors
  if (err.code === "FORBIDDEN" || err.message === "Forbidden") {
    return res.status(403).json({
      success: false,
      error: {
        code: "FORBIDDEN",
        subCode: err.subCode || undefined,
        message: err.message && err.message !== "Forbidden" ? err.message : "Insufficient permissions"
      }
    });
  }

  // PostgreSQL unique violation
  if (err.code === "23505") {
    return res.status(409).json({
      success: false,
      error: {
        code: "CONFLICT",
        message: "A record with this unique value already exists"
      }
    });
  }

  // PostgreSQL foreign key constraint violation
  if (err.code === "23503") {
    return res.status(409).json({
      success: false,
      error: {
        code: "CONFLICT",
        message: "Cannot delete or modify this record because related historical records exist"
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
