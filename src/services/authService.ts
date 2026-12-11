
import jwt, { JwtPayload, SignOptions } from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { AppDataSource } from '../config/data-source';
import { User } from '../entities/User';
import { UnauthorizedError } from '../utils/errors';
import { config } from '../config/env';
import { createLogger } from '../utils/logger';

const logger = createLogger('AuthService');
const userRepository = AppDataSource.getRepository(User);

interface LoginInput {
    email: string;
    password: string;
}

interface RegisterInput {
    name: string;
    email: string;
    password: string;
    age?: number;
    role?: 'USER' | 'ADMIN';
    isVerified?: boolean;
}

interface TokenPayload extends JwtPayload {
    userId: string;
    email: string;
    role: 'USER' | 'ADMIN';
}

interface AuthResponse {
    token: string;
    user: {
        id: string;
        email: string;
        name: string;
        role: 'USER' | 'ADMIN';
        age?: number | null;
        isActive: boolean;
        createdAt?: Date;
    };
}

export class AuthService {

    /**
     * Login user and generate JWT token
     */
    static async login(input: LoginInput): Promise<AuthResponse> {
        const email = String(input.email || '').trim().toLowerCase();
        const password = String(input.password || '');

        const user = await userRepository.findOne({
            where: { email },
            select: [
                'id',
                'email',
                'name',
                'password',
                'role',
                'isVerified',
                'isActive',
                'age',
                'createdAt',
            ],
        });

        if (!user) {
            logger.warn('Login attempt with non-existent email', { email });
            throw new UnauthorizedError('Invalid email or password');
        }

        if (!user.isVerified) {
            logger.warn('Login attempt for unverified account', { email });
            throw new UnauthorizedError(
                'Please verify your email address before logging in. Check your inbox for the verification link.'
            );
        }

        if (!user.isActive) {
            logger.warn('Login attempt for inactive account', { email });
            throw new UnauthorizedError('Account is deactivated');
        }

        const passwordMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordMatch) {
            logger.warn('Login attempt with wrong password', { email });
            throw new UnauthorizedError('Invalid email or password');
        }

        const tokenPayload: TokenPayload = {
            userId: String(user.id),
            email: user.email,
            role: user.role,
        };

        const token = jwt.sign(
            tokenPayload,
            config.jwt.secret,
            {
                expiresIn: config.jwt.expiresIn as SignOptions['expiresIn'],
            }
        );

        logger.info('User logged in successfully', {
            userId: user.id,
            email,
            role: user.role,
        });

        return {
            token,
            user: {
                id: String(user.id),
                email: user.email,
                name: user.name,
                role: user.role,
                age: user.age,
                isActive: user.isActive,
                createdAt: user.createdAt,
            },
        };
    }

    /**
     * Register / create a new user or ADMIN account
     */
    static async register(input: RegisterInput) {
        const { name, email, password, age, role = 'USER', isVerified } = input;

        const normalizedEmail = String(email || '').trim().toLowerCase();

        const normalizedRole: 'USER' | 'ADMIN' =
            String(role).trim().toUpperCase() === 'ADMIN' ? 'ADMIN' : 'USER';

        const existing = await userRepository.findOne({
            where: { email: normalizedEmail },
            select: ['id'],
        });

        if (existing) {
            throw new UnauthorizedError('Email is already registered');
        }

        const passwordHash = await bcrypt.hash(String(password), 10);

        const newUser = userRepository.create({
            name: String(name || '').trim(),
            email: normalizedEmail,
            password: passwordHash,
            role: normalizedRole,
            isActive: true,
            isVerified: isVerified ?? (normalizedRole === 'ADMIN'),
            ...(age !== undefined ? { age } : {}),
        } as Partial<User>);

        const savedUser = await userRepository.save(newUser);

        logger.info('Account created', {
            userId: savedUser.id,
            email: savedUser.email,
            role: savedUser.role,
        });

        return {
            id: String(savedUser.id),
            name: savedUser.name,
            email: savedUser.email,
            role: savedUser.role,
            age: savedUser.age,
            isActive: savedUser.isActive,
            createdAt: savedUser.createdAt,
        };
    }

    /**
     * Change password for the authenticated user
     */
    static async changePassword(
        userId: number | string,
        currentPassword: string,
        newPassword: string
    ) {
        const user = await userRepository.findOne({
            where: { id: Number(userId) },
            select: ['id', 'password', 'isActive'],
        });

        if (!user) {
            throw new UnauthorizedError('User not found');
        }

        if (!user.isActive) {
            throw new UnauthorizedError('Account is deactivated');
        }

        const isMatch = await bcrypt.compare(
            String(currentPassword || ''),
            user.password
        );

        if (!isMatch) {
            throw new UnauthorizedError('Current password is incorrect');
        }

        user.password = await bcrypt.hash(String(newPassword), 10);
        await userRepository.save(user);

        logger.info('User password changed', { userId: user.id });

        return {
            updated: true,
        };
    }

    /**
     * Verify JWT token
     */
    static async verifyToken(token: string): Promise<TokenPayload> {
        try {
            const decoded = jwt.verify(
                token,
                config.jwt.secret
            );

            if (
                typeof decoded === 'string' ||
                typeof decoded.userId !== 'string' ||
                typeof decoded.email !== 'string'
            ) {
                throw new UnauthorizedError('Invalid token payload');
            }

            return decoded as TokenPayload;

        } catch (error: unknown) {

            if (error instanceof UnauthorizedError) {
                throw error;
            }

            if (error instanceof jwt.TokenExpiredError) {
                throw new UnauthorizedError('Token has expired');
            }

            if (error instanceof jwt.JsonWebTokenError) {
                throw new UnauthorizedError('Invalid token');
            }

            throw new UnauthorizedError('Authentication failed');
        }
    }

    /**
     * Get user from JWT token
     */
    static async getUserFromToken(token: string): Promise<User> {
        const decoded = await this.verifyToken(token);

        const user = await userRepository.findOne({
            where: { id: Number(decoded.userId) },
            select: [
                'id',
                'email',
                'name',
                'role',
                'isActive',
                'age',
                'createdAt',
            ],
        });

        if (!user) {
            throw new UnauthorizedError('User not found');
        }

        if (!user.isActive) {
            throw new UnauthorizedError('Account is deactivated');
        }

        return user;
    }
}
