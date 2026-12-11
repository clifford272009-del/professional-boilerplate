
import { Request, Response } from 'express';
import { TaskService } from '../services/taskService';
import { sendSuccess } from '../utils/response';

export class TaskController {
  static async getAll(req: Request, res: Response) {
    const userId = Number(req.user!.userId);
    const role = req.user!.role;

    const tasks = await TaskService.findAll(userId, role);

    return sendSuccess(res, tasks, 'Tasks retrieved successfully');
  }

  static async getById(req: Request, res: Response) {
    const id = Number(req.params.id);
    const userId = Number(req.user!.userId);
    const role = req.user!.role;

    const task = await TaskService.findById(id, userId, role);

    return sendSuccess(res, task, 'Task retrieved successfully');
  }

  
static async create(req: Request, res: Response) {
  const userId = Number(req.user!.userId);
  const role = req.user!.role;

  const task = await TaskService.create(userId, req.body, role);

  return sendSuccess(res, task, 'Task created successfully', 201);
}

  static async update(req: Request, res: Response) {
    const id = Number(req.params.id);
    const userId = Number(req.user!.userId);
    const role = req.user!.role;

    const task = await TaskService.update(id, userId, role, req.body);

    return sendSuccess(res, task, 'Task updated successfully');
  }

  static async setDisabled(req: Request, res: Response) {
    const id = Number(req.params.id);
    const role = req.user!.role;
    const disabled = req.body.disabled;

    const task = await TaskService.setDisabled(id, role, disabled);

    return sendSuccess(
      res,
      task,
      disabled ? 'Task disabled successfully' : 'Task enabled successfully'
    );
  }

  static async delete(req: Request, res: Response) {
    const id = Number(req.params.id);
    const userId = Number(req.user!.userId);
    const role = req.user!.role;

    await TaskService.delete(id, userId, role);

    return sendSuccess(res, null, 'Task deleted successfully');
  }
}
