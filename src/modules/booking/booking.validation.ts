import { z } from 'zod';

export const createBookingSchema = z.object({
  body: z.object({
    event_id: z.number().int().positive('Event ID must be a positive integer'),
    tickets_booked: z.number().int().positive('Tickets booked must be a positive integer'),
  }),
});

export const cancelBookingSchema = z.object({
  params: z.object({
    id: z.string().transform(val => parseInt(val, 10)).refine(val => val > 0 && val <= 2147483647, 'Invalid booking ID'),
  }),
});

export const getBookingsSchema = z.object({});