const UserRepository = require("../repositories/UserRepository");
const { generateTokens } = require("../utils/tokenUtils");

class AuthService {
  static async register(email, password, firstName, lastName, role) {
    // Check if user already exists
    const existingUser = await UserRepository.findByEmail(email);
    if (existingUser) {
      const err = new Error("Email already registered");
      err.code = "CONFLICT";
      throw err;
    }

    // Create user
    const user = await UserRepository.create(email, password, firstName, lastName, role);

    // Generate tokens
    const tokens = generateTokens({
      id: user.id,
      email: user.email,
      role: user.role
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role
      },
      ...tokens
    };
  }

  static async login(email, password) {
    // Find user
    const user = await UserRepository.findByEmail(email);
    if (!user) {
      const err = new Error("Invalid email or password");
      err.code = "UNAUTHORIZED";
      throw err;
    }

    // Verify password
    const isValid = await UserRepository.verifyPassword(user.password_hash, password);
    if (!isValid) {
      const err = new Error("Invalid email or password");
      err.code = "UNAUTHORIZED";
      throw err;
    }

    // Generate tokens
    const tokens = generateTokens({
      id: user.id,
      email: user.email,
      role: user.role
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role
      },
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

    return {
      id: user.id,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      role: user.role,
      createdAt: user.created_at
    };
  }
}

module.exports = AuthService;
