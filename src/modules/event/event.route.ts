import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { 
  createEventSchema, 
  updateEventSchema, 
  eventIdParamSchema, 
  listEventsQuerySchema 
} from './event.validation.js';
import { 
  createEventController, 
  listEventsController, 
  getEventController, 
  updateEventController, 
  deleteEventController 
} from './event.controller.js';

export const eventRouter = Router();

// Public routes
eventRouter.get('/', validate({ query: listEventsQuerySchema }), listEventsController);
eventRouter.get('/:id', validate({ params: eventIdParamSchema }), getEventController);

// Protected routes (organizer only)
eventRouter.post('/', authenticate, authorize('organizer'), validate({ body: createEventSchema }), createEventController);
eventRouter.patch('/:id', authenticate, authorize('organizer'), validate({ body: updateEventSchema, params: eventIdParamSchema }), updateEventController);
eventRouter.delete('/:id', authenticate, authorize('organizer'), validate({ params: eventIdParamSchema }), deleteEventController);