
import { AppDataSource } from '../config/data-source';
import { User } from '../entities/User';
import { NotFoundError, ConflictError } from '../utils/errors';
import bcrypt from 'bcrypt';

const userRepository = AppDataSource.getRepository(User);

interface FindAllOptions {
  page: number;
  limit: number;
  sort: string;
  order: 'ASC' | 'DESC';
}

interface CreateUserInput {
  name: string;
  email: string;
  password: string;
}

interface UpdateUserInput {
  name?: string;
  email?: string;
  age?: number;
  isActive?: boolean;
  role?: 'USER' | 'ADMIN';
}

const ALLOWED_SORT_FIELDS = new Set([
  'id',
  'name',
  'email',
  'createdAt',
  'updatedAt',
]);

export class UserService {
  static async findAll(options: FindAllOptions): Promise<[User[], number]> {
    const { page, limit, sort, order } = options;
    const skip = (page - 1) * limit;
    const safeSort = ALLOWED_SORT_FIELDS.has(sort) ? sort : 'createdAt';

    return userRepository.findAndCount({
      select: [
        'id',
        'name',
        'email',
        'role',
        'isActive',
        'isVerified',
        'createdAt',
        'updatedAt',
      ],
      order: { [safeSort]: order },
      skip,
      take: limit,
    });
  }

  static async findById(id: string): Promise<User> {
    const user = await userRepository.findOne({
      where: { id: Number(id) },
      select: [
        'id',
        'name',
        'email',
        'role',
        'isActive',
        'isVerified',
        'age',
        'createdAt',
        'updatedAt',
      ],
    });

    if (!user) {
      throw new NotFoundError('User', id);
    }

    return user;
  }

  // Admin-created users are automatically verified and active.
  static async create(data: CreateUserInput): Promise<User> {
    const normalizedEmail = data.email.trim().toLowerCase();

    const existing = await userRepository.findOne({
      where: { email: normalizedEmail },
    });

    if (existing) {
      throw new ConflictError('A user with this email already exists');
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);

    const user = userRepository.create({
      name: data.name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: 'USER',
      isVerified: true,
      isActive: true,
    });

    const savedUser = await userRepository.save(user);

    return this.findById(String(savedUser.id));
  }

  static async update(
    id: string,
    data: UpdateUserInput
  ): Promise<User> {
    const user = await userRepository.findOne({
      where: { id: Number(id) },
    });

    if (!user) {
      throw new NotFoundError('User', id);
    }

    // Prevent ADMIN accounts from being disabled.
    if (user.role === 'ADMIN' && data.isActive === false) {
      throw new ConflictError('Admin accounts cannot be disabled');
    }

    const updateData: UpdateUserInput = {};

    if (data.name !== undefined) {
      updateData.name = data.name.trim();
    }

    if (data.age !== undefined) {
      updateData.age = data.age;
    }

    if (data.isActive !== undefined) {
      updateData.isActive = data.isActive;
    }

    if (data.role !== undefined) {
      updateData.role = data.role;

      // Automatically activate an account when switched to ADMIN.
      if (data.role === 'ADMIN') {
        updateData.isActive = true;
      }
    }

    if (data.email !== undefined) {
      const normalizedEmail = data.email.trim().toLowerCase();

      if (normalizedEmail !== user.email) {
        const existing = await userRepository.findOne({
          where: { email: normalizedEmail },
        });

        if (existing) {
          throw new ConflictError('A user with this email already exists');
        }
      }

      updateData.email = normalizedEmail;
    }

    Object.assign(user, updateData);

    await userRepository.save(user);

    return this.findById(id);
  }

  static async delete(id: string): Promise<void> {
    const user = await userRepository.findOne({
      where: { id: Number(id) },
    });

    if (!user) {
      throw new NotFoundError('User', id);
    }

    if (user.role === 'ADMIN') {
      throw new ConflictError('Admin accounts cannot be deleted');
    }

    await userRepository.remove(user);
  }
}
