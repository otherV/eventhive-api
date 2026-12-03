import express, { Request, Response, NextFunction } from 'express';
import { env } from './config/env.js';
import { errorHandler } from './middleware/error.middleware.js';
import { AppError } from './utils/AppError.js';
import { authRouter } from './modules/auth/auth.route.js';
import { eventRouter } from './modules/event/event.route.js';
import { bookingRouter } from './modules/booking/booking.route.js';

export const app = express();

app.use(express.json());

// Health check
app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API routes
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/events', eventRouter);
app.use('/api/v1/bookings', bookingRouter);

// 404 handler for unknown routes
app.use((_req: Request, _res: Response, next: NextFunction) => {
  next(AppError.notFound('Route not found'));
});

// Centralized error handling
app.use(errorHandler);