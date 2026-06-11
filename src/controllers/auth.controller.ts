import { Request, Response } from 'express';
import { authService } from '../services/auth.service.js';

export class AuthController {
  /**
   * Handle user login
   */
  async login(req: Request, res: Response) {
    try {
      const result = await authService.login(req.body);
      res.status(200).json({
        success: true,
        data: result
      });
    } catch (error: any) {
      // Return 401 for invalid credentials
      const status = error.message === 'Invalid credentials' ? 401 : 400;
      res.status(status).json({
        success: false,
        error: error.message
      });
    }
  }
}

export const authController = new AuthController();
