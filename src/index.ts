
import 'reflect-metadata';
import express from 'express';
import cors from 'cors';
import { AppDataSource } from './config/data-source';
import { seedUsers } from './utils/seedUsers';
import { createLogger } from './utils/logger';

import { userRoutes } from './routes/userRoutes';
import { authRoutes } from './routes/authRoutes';
import { taskRoutes } from './routes/taskRoutes';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

const logger = createLogger('Server');
const app = express();
const env = process.env as Record<string, any>;
const PORT = env.PORT || 3000;

app.set('trust proxy', 1);

// CORS Middleware
app.use(cors({
    origin: 'http://localhost:4200',
    credentials: true,
}));

// Parsing Middlewares
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true }));

// Health Check Route
app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'OK',
        database: AppDataSource.isInitialized ? 'connected' : 'disconnected'
    });
});

// Register API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/tasks', taskRoutes);

// Error Handlers
app.use(notFoundHandler);
app.use(errorHandler);

// Initialize Database, Seed Default Accounts, and Start Server
AppDataSource.initialize()
    .then(async () => {
        logger.info('Data Source has been initialized successfully.');

        await seedUsers();
        logger.info('Default user and admin accounts seeded.');

        app.listen(PORT, () => {
            logger.info(`Server is running on port ${PORT}`);
        });
    })
    .catch((error) => {
        logger.error('Error during Data Source initialization:', error);
    });
