import { Request, Response } from 'express';
import { AuthService } from '../services/authService';
import { UnauthorizedError } from '../utils/errors';
import { sendSuccess } from '../utils/response';
import { createLogger } from '../utils/logger';

const logger = createLogger('AuthController');

export class AuthController {
  /**
   * POST /api/auth/login
   */
  static async login(req: Request, res: Response) {
    const { email, password } = req.body;

    const authResponse = await AuthService.login({ email, password });

    logger.info('Login successful', { userId: authResponse.user.id });
    sendSuccess(res, authResponse, 'Login successful');
  }

  /**
   * GET /api/auth/me - Get current user from token
   */
  static async getMe(req: Request, res: Response) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('No token provided');
    }

    const token = authHeader.split(' ')[1];
    const user = await AuthService.getUserFromToken(token);

    sendSuccess(res, user);
  }

  /**
   * POST /api/auth/change-password - Change password of logged-in user
   */
  static async changePassword(req: Request, res: Response) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('No token provided');
    }

    const token = authHeader.split(' ')[1];
    const currentUser = await AuthService.getUserFromToken(token);
    const { currentPassword, newPassword } = req.body;

    const result = await (AuthService as any).changePassword(
      currentUser.id,
      currentPassword,
      newPassword
    );

    logger.info('Password updated', { userId: currentUser.id });
    sendSuccess(res, result ?? { updated: true }, 'Password updated successfully');
  }

  /**
   * POST /api/auth/create-admin - Create an ADMIN account
   * Note: Protect this route with your auth + admin middleware if you want only ADMINs to create admins
   */
  static async createAdmin(req: Request, res: Response) {
    const { name, email, password, age } = req.body;

    const createdAdmin = await (AuthService as any).register({
      name,
      email,
      password,
      age,
      role: 'ADMIN',
    });

    logger.info('Admin account created', { email });
    sendSuccess(res, createdAdmin, 'Admin account created successfully');
  }
}