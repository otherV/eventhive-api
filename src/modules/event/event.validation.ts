import { z } from 'zod';

const twoDecimals = (v: number) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-9;

export const createEventSchema = z.object({
  title: z.string().min(1, 'Title is required').max(255),
  description: z.string().min(1, 'Description is required'),
  category: z.string().min(1, 'Category is required').max(100),
  date: z.string().datetime({ offset: true }),
  location: z.string().min(1, 'Location is required').max(255),
  total_seats: z.number().int().positive('Total seats must be a positive integer'),
  price: z.number().nonnegative('Price must be non-negative').refine(twoDecimals, 'Price must have at most 2 decimal places'),
});

export const updateEventSchema = z.object({
  title: z.string().min(1, 'Title is required').max(255).optional(),
  description: z.string().min(1, 'Description is required').optional(),
  category: z.string().min(1, 'Category is required').max(100).optional(),
  date: z.string().datetime({ offset: true }).optional(),
  location: z.string().min(1, 'Location is required').max(255).optional(),
  total_seats: z.number().int().positive('Total seats must be a positive integer').optional(),
  price: z.number().nonnegative('Price must be non-negative').refine(twoDecimals, 'Price must have at most 2 decimal places').optional(),
}).refine(data => Object.keys(data).length > 0, {
  message: 'At least one field is required for update',
});

export const eventIdParamSchema = z.object({
  id: z.string().transform(val => parseInt(val, 10)).refine(val => val > 0 && val <= 2147483647, 'Invalid event ID'),
});

export const listEventsQuerySchema = z.object({
  search: z.string().optional(),
});