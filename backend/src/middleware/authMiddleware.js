const jwt = require("jsonwebtoken");
const UserRepository = require("../repositories/UserRepository");

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      const err = new Error("Unauthorized");
      err.code = "UNAUTHORIZED";
      throw err;
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Retrieve verified user identity, role, and live account status from database
    const user = await UserRepository.findById(decoded.id);
    if (!user) {
      const err = new Error("Unauthorized");
      err.code = "UNAUTHORIZED";
      throw err;
    }

    const accountStatus = user.account_status || (user.is_active === false ? "suspended" : "active");

    if (accountStatus === "pending") {
      const err = new Error("Your account is pending administrator approval");
      err.code = "FORBIDDEN";
      err.subCode = "ACCOUNT_PENDING";
      throw err;
    }

    if (accountStatus === "rejected") {
      const err = new Error("Your registration request was rejected");
      err.code = "FORBIDDEN";
      err.subCode = "ACCOUNT_REJECTED";
      throw err;
    }

    if (accountStatus === "suspended" || user.is_active === false) {
      const err = new Error("Your account has been suspended");
      err.code = "FORBIDDEN";
      err.subCode = "ACCOUNT_SUSPENDED";
      throw err;
    }

    req.user = {
      id: user.id,
      email: user.email,
      role: user.role,
      accountStatus,
      isActive: user.is_active !== false,
      mustChangePassword: Boolean(user.must_change_password)
    };
    next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      err.code = "UNAUTHORIZED";
      err.message = "Token expired";
    } else if (err.name === "JsonWebTokenError") {
      err.code = "UNAUTHORIZED";
      err.message = "Invalid token";
    } else if (!err.code) {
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

const requireAdmin = authorize("admin");

module.exports = { authenticate, authorize, requireAdmin };
