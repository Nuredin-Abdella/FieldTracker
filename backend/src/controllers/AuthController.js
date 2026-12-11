const AuthService = require("../services/AuthService");

class AuthController {
  static async register(req, res, next) {
    try {
      const { email, password, firstName, lastName, role } = req.validatedBody;
      
      const result = await AuthService.register(email, password, firstName, lastName, role);

      res.status(201).json({
        success: true,
        data: result,
        message: "User registered successfully"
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
}

module.exports = AuthController;
