
import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/authService';
import { UnauthorizedError, ForbiddenError } from '../utils/errors';
import { createLogger } from '../utils/logger';

const logger = createLogger('AuthMiddleware');

// Extend Express Request type to include user
declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        email: string;
        role: 'USER' | 'ADMIN';
      };
    }
  }
}

/**
 * Authentication middleware
 * Validates JWT and loads current user information from database
 */
export const authMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('No valid authorization token provided');
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      throw new UnauthorizedError('No token provided');
    }

    // Load the current user and role from the database
    const currentUser = await AuthService.getUserFromToken(token);

    if (!currentUser || !currentUser.id || !currentUser.email) {
      throw new UnauthorizedError('Invalid user token');
    }

    if (currentUser.role !== 'USER' && currentUser.role !== 'ADMIN') {
      throw new UnauthorizedError('Invalid user role');
    }

    req.user = {
      userId: String(currentUser.id),
      email: currentUser.email,
      role: currentUser.role,
    };

    logger.debug('Token validated', {
      userId: req.user.userId,
      role: req.user.role,
    });

    next();
  } catch (error) {
    logger.warn('Authentication failed', {
      path: req.path,
      error: error instanceof Error ? error.message : error,
    });

    if (error instanceof UnauthorizedError) {
      next(error);
    } else {
      next(new UnauthorizedError('Authentication failed'));
    }
  }
};

/**
 * Role authorization middleware
 * Restricts routes to specified roles
 */
export const requireRole = (...allowedRoles: Array<'USER' | 'ADMIN'>) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new ForbiddenError('You do not have permission to access this resource'));
    }

    next();
  };
};
