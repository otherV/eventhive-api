import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { 
  createEventSchema, 
  updateEventSchema, 
  getEventSchema, 
  listEventsSchema 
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
eventRouter.get('/', validate(listEventsSchema), listEventsController);
eventRouter.get('/:id', validate(getEventSchema), getEventController);

// Protected routes (organizer only)
eventRouter.post('/', authenticate, authorize('organizer'), validate(createEventSchema), createEventController);
eventRouter.patch('/:id', authenticate, authorize('organizer'), validate(updateEventSchema), updateEventController);
eventRouter.delete('/:id', authenticate, authorize('organizer'), validate(getEventSchema), deleteEventController);