const pool = require("../config/database");
const UserRepository = require("../repositories/UserRepository");
const AdminRepository = require("../repositories/AdminRepository");
const { generateTokens, verifyRefreshToken } = require("../utils/tokenUtils");

function parseNameParts({ fullName, firstName, lastName }) {
  if (firstName && firstName.trim()) {
    return {
      firstName: firstName.trim(),
      lastName: lastName ? lastName.trim() : ""
    };
  }
  const cleaned = (fullName || "").trim().replace(/\s+/g, " ");
  if (!cleaned) {
    return { firstName: "", lastName: "" };
  }
  const parts = cleaned.split(" ");
  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(" ")
  };
}

class AuthService {
  static async register({
    email,
    password,
    firstName,
    lastName,
    fullName,
    phoneNumber,
    role
  }) {
    // Public registration must strictly create Field Worker accounts only
    if (role && role !== "field_worker") {
      const err = new Error(
        "Public registration is restricted to Field Worker accounts only"
      );
      err.code = "FORBIDDEN";
      throw err;
    }

    const existingUser = await UserRepository.findByEmail(email);
    if (existingUser) {
      const err = new Error("Email already registered");
      err.code = "CONFLICT";
      throw err;
    }

    const nameParts = parseNameParts({ fullName, firstName, lastName });
    if (!nameParts.firstName) {
      const err = new Error("Full name is required");
      err.isJoi = true;
      err.details = [{ field: "fullName", message: "Full name is required" }];
      throw err;
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      // Always enforce field_worker role and pending status on backend
      const user = await UserRepository.create(
        {
          email,
          password,
          firstName: nameParts.firstName,
          lastName: nameParts.lastName,
          phoneNumber: phoneNumber || null,
          role: "field_worker",
          accountStatus: "pending",
          isActive: false,
          mustChangePassword: false
        },
        client
      );

      await UserRepository.recordStatusHistory(
        {
          userId: user.id,
          previousStatus: null,
          newStatus: "pending",
          changedBy: user.id,
          reason: "Public Field Worker registration submitted"
        },
        client
      );

      await AdminRepository.logAdminActivity(
        {
          actorId: user.id,
          targetUserId: user.id,
          actionType: "registration_submitted",
          details: {
            email: user.email,
            role: "field_worker",
            accountStatus: "pending"
          }
        },
        client
      );

      await client.query("COMMIT");

      // Do NOT issue an authenticated session/token to a pending user
      return {
        user: UserRepository.formatSafeUser(user),
        requiresApproval: true
      };
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }

  static async login(email, password) {
    const user = await UserRepository.findByEmail(email);
    if (!user) {
      const err = new Error("Invalid email or password");
      err.code = "UNAUTHORIZED";
      throw err;
    }

    const isValid = await UserRepository.verifyPassword(user.password_hash, password);
    if (!isValid) {
      const err = new Error("Invalid email or password");
      err.code = "UNAUTHORIZED";
      throw err;
    }

    const accountStatus =
      user.account_status || (user.is_active === false ? "suspended" : "active");

    if (accountStatus === "pending") {
      const err = new Error(
        "Your account is pending administrator approval. Please wait until an administrator approves your registration."
      );
      err.code = "FORBIDDEN";
      err.subCode = "ACCOUNT_PENDING";
      throw err;
    }

    if (accountStatus === "rejected") {
      const reasonSuffix = user.rejection_reason ? ` Reason: ${user.rejection_reason}` : "";
      const err = new Error(
        `Your registration request was rejected.${reasonSuffix}`
      );
      err.code = "FORBIDDEN";
      err.subCode = "ACCOUNT_REJECTED";
      throw err;
    }

    if (accountStatus === "suspended" || user.is_active === false) {
      const err = new Error(
        "Your account has been suspended. Please contact an administrator."
      );
      err.code = "FORBIDDEN";
      err.subCode = "ACCOUNT_SUSPENDED";
      throw err;
    }

    const updatedUser = (await UserRepository.updateLastLogin(user.id)) || user;

    const tokens = generateTokens({
      id: updatedUser.id,
      email: updatedUser.email,
      role: updatedUser.role
    });

    return {
      user: UserRepository.formatSafeUser(updatedUser),
      ...tokens
    };
  }

  static async getProfile(userId) {
    const user = await UserRepository.findById(userId);
    if (!user) {
      const err = new Error("User not found");
      err.code = "NOT_FOUND";
      throw err;
    }

    return UserRepository.formatSafeUser(user);
  }

  static async changePassword(userId, currentPassword, newPassword) {
    const user = await UserRepository.findByIdWithHash(userId);
    if (!user) {
      const err = new Error("User not found");
      err.code = "NOT_FOUND";
      throw err;
    }

    const isValid = await UserRepository.verifyPassword(user.password_hash, currentPassword);
    if (!isValid) {
      const err = new Error("Current password is incorrect");
      err.code = "UNAUTHORIZED";
      throw err;
    }

    if (currentPassword === newPassword) {
      const err = new Error("New password must be different from your current password");
      err.isJoi = true;
      err.details = [
        { field: "newPassword", message: "New password must be different from your current password" }
      ];
      throw err;
    }

    const updated = await UserRepository.updatePassword(userId, newPassword, false);

    await AdminRepository.logAdminActivity({
      actorId: userId,
      targetUserId: userId,
      actionType: "password_changed",
      details: { selfService: true }
    });

    return UserRepository.formatSafeUser(updated);
  }

  static async refreshAccessToken(refreshToken) {
    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch {
      const err = new Error("Invalid or expired refresh token");
      err.code = "UNAUTHORIZED";
      throw err;
    }

    const user = await UserRepository.findById(decoded.id);
    if (!user) {
      const err = new Error("User not found");
      err.code = "UNAUTHORIZED";
      throw err;
    }

    const accountStatus =
      user.account_status || (user.is_active === false ? "suspended" : "active");
    if (accountStatus !== "active" || user.is_active === false) {
      const err = new Error("Account is not active");
      err.code = "FORBIDDEN";
      throw err;
    }

    const tokens = generateTokens({
      id: user.id,
      email: user.email,
      role: user.role
    });

    return {
      user: UserRepository.formatSafeUser(user),
      ...tokens
    };
  }

  static async listUsers() {
    const users = await UserRepository.findAll();
    return users.map((u) => UserRepository.formatSafeUser(u));
  }
}

module.exports = AuthService;
module.exports.parseNameParts = parseNameParts;
