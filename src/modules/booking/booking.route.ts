import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { 
  createBookingSchema, 
  bookingIdParamSchema 
} from './booking.validation.js';
import { 
  createBookingController, 
  listBookingsController, 
  cancelBookingController 
} from './booking.controller.js';

export const bookingRouter = Router();

// All booking routes require authentication
bookingRouter.use(authenticate);

bookingRouter.post('/', validate({ body: createBookingSchema }), createBookingController);
bookingRouter.get('/', listBookingsController);
bookingRouter.patch('/:id/cancel', validate({ params: bookingIdParamSchema }), cancelBookingController);