import { z } from 'zod';

export const createEventSchema = z.object({
  body: z.object({
    title: z.string().min(1, 'Title is required').max(255),
    description: z.string().min(1, 'Description is required'),
    category: z.string().min(1, 'Category is required').max(100),
    date: z.string().datetime({ offset: true }, 'Date must be a valid ISO 8601 datetime'),
    location: z.string().min(1, 'Location is required').max(255),
    total_seats: z.number().int().positive('Total seats must be a positive integer'),
    price: z.number().nonnegative('Price must be non-negative').refine(val => val * 100 % 1 === 0, 'Price must have at most 2 decimal places'),
  }),
});

export const updateEventSchema = z.object({
  body: z.object({
    title: z.string().min(1, 'Title is required').max(255).optional(),
    description: z.string().min(1, 'Description is required').optional(),
    category: z.string().min(1, 'Category is required').max(100).optional(),
    date: z.string().datetime({ offset: true }, 'Date must be a valid ISO 8601 datetime').optional(),
    location: z.string().min(1, 'Location is required').max(255).optional(),
    total_seats: z.number().int().positive('Total seats must be a positive integer').optional(),
    price: z.number().nonnegative('Price must be non-negative').refine(val => val * 100 % 1 === 0, 'Price must have at most 2 decimal places').optional(),
  }).refine(data => Object.keys(data).length > 0, {
    message: 'At least one field is required for update',
  }),
  params: z.object({
    id: z.string().transform(val => parseInt(val, 10)).refine(val => val > 0 && val <= 2147483647, 'Invalid event ID'),
  }),
});

export const getEventSchema = z.object({
  params: z.object({
    id: z.string().transform(val => parseInt(val, 10)).refine(val => val > 0 && val <= 2147483647, 'Invalid event ID'),
  }),
});

export const listEventsSchema = z.object({
  query: z.object({
    search: z.string().optional(),
  }),
});