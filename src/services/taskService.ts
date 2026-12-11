
import { AppDataSource } from '../config/data-source';
import { Task } from '../entities/Task';
import { User } from '../entities/User';
import { NotFoundError, ForbiddenError } from '../utils/errors';

type UserRole = 'USER' | 'ADMIN';

interface CreateTaskInput {
  title: string;
  description?: string | null;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH';
  dueDate?: string | null;
  assigneeId?: number | null;
}

interface UpdateTaskInput {
  title?: string;
  description?: string | null;
  status?: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
  priority?: 'LOW' | 'MEDIUM' | 'HIGH';
  dueDate?: string | null;
  assigneeId?: number | null;
}

const taskRepository = AppDataSource.getRepository(Task);
const userRepository = AppDataSource.getRepository(User);

export class TaskService {
  static async findAll(userId: number, role: UserRole): Promise<Task[]> {
    return taskRepository.find({
      where: role === 'ADMIN' ? {} : { userId },
      relations: ['user'],
      order: { createdAt: 'DESC' },
    });
  }

  static async findById(
    id: number,
    userId: number,
    role: UserRole
  ): Promise<Task> {
    const task = await taskRepository.findOne({
      where: role === 'ADMIN' ? { id } : { id, userId },
      relations: ['user'],
    });

    if (!task) {
      throw new NotFoundError('Task', String(id));
    }

    return task;
  }

  // Create task
  static async create(
    userId: number,
    data: CreateTaskInput,
    role: UserRole = 'USER'
  ): Promise<Task> {
    const loggedInUser = await userRepository.findOne({
      where: { id: userId },
    });

    if (!loggedInUser) {
      throw new NotFoundError('User', String(userId));
    }

    let assignee = loggedInUser;

    if (role === 'ADMIN' && data.assigneeId != null) {
      const selectedUser = await userRepository.findOne({
        where: {
          id: Number(data.assigneeId),
          isActive: true,
        },
      });

      if (!selectedUser) {
        throw new NotFoundError('Active User', String(data.assigneeId));
      }

      assignee = selectedUser;
    } else if (role !== 'ADMIN' && data.assigneeId != null) {
      throw new ForbiddenError('Only administrators can assign tasks to other users');
    }

    const task = taskRepository.create({
      title: data.title,
      description: data.description ?? null,
      priority: data.priority ?? 'MEDIUM',
      dueDate: data.dueDate ?? null,
      status: 'PENDING',
      user: assignee,
      userId: assignee.id,
      disabled: false,
    });

    return taskRepository.save(task);
  }

  // Update task
  static async update(
    id: number,
    userId: number,
    role: UserRole,
    data: UpdateTaskInput
  ): Promise<Task> {
    const task = await this.findById(id, userId, role);

    if (data.title !== undefined) task.title = data.title;
    if (data.description !== undefined) task.description = data.description;
    if (data.status !== undefined) task.status = data.status;
    if (data.priority !== undefined) task.priority = data.priority;
    if (data.dueDate !== undefined) task.dueDate = data.dueDate;

    if (data.assigneeId !== undefined) {
      if (role !== 'ADMIN') {
        throw new ForbiddenError('Only administrators can reassign tasks');
      }

      if (data.assigneeId === null) {
        throw new ForbiddenError('A task must have an assigned user');
      }

      const selectedUser = await userRepository.findOne({
        where: {
          id: Number(data.assigneeId),
          isActive: true,
        },
      });

      if (!selectedUser) {
        throw new NotFoundError('Active User', String(data.assigneeId));
      }

      task.user = selectedUser;
      task.userId = selectedUser.id;
    }

    return taskRepository.save(task);
  }

  // Enable or disable task
  static async setDisabled(
    id: number,
    role: UserRole,
    disabled: boolean
  ): Promise<Task> {
    if (role !== 'ADMIN') {
      throw new ForbiddenError('Only administrators can enable or disable tasks');
    }

    const task = await taskRepository.findOne({
      where: { id },
    });

    if (!task) {
      throw new NotFoundError('Task', String(id));
    }

    task.disabled = disabled;

    return taskRepository.save(task);
  }

  // Delete task
  static async delete(
    id: number,
    userId: number,
    role: UserRole
  ): Promise<void> {
    const task = await this.findById(id, userId, role);
    await taskRepository.remove(task);
  }
}
