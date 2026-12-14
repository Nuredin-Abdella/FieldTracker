const AuthService = require("../services/AuthService");

class AuthController {
  static async register(req, res, next) {
    try {
      const {
        email,
        password,
        firstName,
        lastName,
        fullName,
        phoneNumber,
        role
      } = req.validatedBody;

      const result = await AuthService.register({
        email,
        password,
        firstName,
        lastName,
        fullName,
        phoneNumber,
        role
      });

      res.status(201).json({
        success: true,
        data: result,
        message:
          "Registration submitted successfully. Your account is pending administrator approval."
      });
    } catch (err) {
      next(err);
    }
  }

  static async login(req, res, next) {
    try {
      const { email, password } = req.validatedBody;

      const result = await AuthService.login(email, password);

      res.json({
        success: true,
        data: result,
        message: "Login successful"
      });
    } catch (err) {
      next(err);
    }
  }

  static async getProfile(req, res, next) {
    try {
      const userId = req.user.id;
      const profile = await AuthService.getProfile(userId);

      res.json({
        success: true,
        data: profile,
        message: "Profile retrieved"
      });
    } catch (err) {
      next(err);
    }
  }

  static async changePassword(req, res, next) {
    try {
      const { currentPassword, newPassword } = req.validatedBody;
      const updatedUser = await AuthService.changePassword(
        req.user.id,
        currentPassword,
        newPassword
      );

      res.json({
        success: true,
        data: { user: updatedUser },
        message: "Password updated successfully"
      });
    } catch (err) {
      next(err);
    }
  }

  static async refreshToken(req, res, next) {
    try {
      const { refreshToken } = req.validatedBody;
      const result = await AuthService.refreshAccessToken(refreshToken);

      res.json({
        success: true,
        data: result,
        message: "Token refreshed"
      });
    } catch (err) {
      next(err);
    }
  }

  static async logout(req, res) {
    res.json({
      success: true,
      data: null,
      message: "Logged out successfully"
    });
  }

  static async listUsers(req, res, next) {
    try {
      const users = await AuthService.listUsers();

      res.json({
        success: true,
        data: users,
        message: "Users retrieved"
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = AuthController;
