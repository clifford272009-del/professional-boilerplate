
import { Router } from 'express';
import { UserController } from '../controllers/userController';
import { authMiddleware, requireRole } from '../middleware/auth';

const router = Router();

// ADMIN ONLY: View all users
router.get(
  '/',
  authMiddleware,
  requireRole('ADMIN'),
  UserController.getAll
);

// ADMIN ONLY: View a specific user
router.get(
  '/:id',
  authMiddleware,
  requireRole('ADMIN'),
  UserController.getById
);

// ADMIN ONLY: Create user
router.post(
  '/',
  authMiddleware,
  requireRole('ADMIN'),
  UserController.create
);

// ADMIN ONLY: Update user (including enable/disable)
router.patch(
  '/:id',
  authMiddleware,
  requireRole('ADMIN'),
  UserController.update
);

// ADMIN ONLY: Delete user
router.delete(
  '/:id',
  authMiddleware,
  requireRole('ADMIN'),
  UserController.delete
);

export const userRoutes = router;
