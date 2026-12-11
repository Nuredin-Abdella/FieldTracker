const jwt = require("jsonwebtoken");

const authenticate = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      const err = new Error("Unauthorized");
      err.code = "UNAUTHORIZED";
      throw err;
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    req.user = decoded;
    next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      err.code = "UNAUTHORIZED";
      err.message = "Token expired";
    } else if (err.name === "JsonWebTokenError") {
      err.code = "UNAUTHORIZED";
      err.message = "Invalid token";
    } else {
      err.code = "UNAUTHORIZED";
    }
    next(err);
  }
};

const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      const err = new Error("Unauthorized");
      err.code = "UNAUTHORIZED";
      return next(err);
    }

    if (!allowedRoles.includes(req.user.role)) {
      const err = new Error("Forbidden");
      err.code = "FORBIDDEN";
      return next(err);
    }

    next();
  };
};

module.exports = { authenticate, authorize };
