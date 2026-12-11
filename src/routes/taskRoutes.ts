
import { Router } from 'express';
import { TaskController } from '../controllers/taskController';
import { authMiddleware, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import {
  createTaskSchema,
  updateTaskSchema,
} from '../dto/task.dto';

const router = Router();

// All task routes require authentication
router.use(authMiddleware);

// Get all tasks
router.get('/', asyncHandler(TaskController.getAll));

// Get one task
router.get('/:id', asyncHandler(TaskController.getById));

// Create task
router.post(
  '/',
  validate(createTaskSchema),
  asyncHandler(TaskController.create)
);

// Update task
router.put(
  '/:id',
  validate(updateTaskSchema),
  asyncHandler(TaskController.update)
);

// Enable or disable task — ADMIN only
router.patch(
  '/:id/disabled',
  requireRole('ADMIN'),
  asyncHandler(TaskController.setDisabled)
);

// Delete task
router.delete('/:id', asyncHandler(TaskController.delete));

export const taskRoutes = router;
    