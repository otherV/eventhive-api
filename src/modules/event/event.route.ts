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

// Protected routes
// Create event - organizer only (check role before since no event to look up)
eventRouter.post('/', authenticate, authorize('organizer'), validate({ body: createEventSchema }), createEventController);
// Update/Delete - check ownership in service after event lookup (404 first, then 403)
eventRouter.patch('/:id', authenticate, validate({ body: updateEventSchema, params: eventIdParamSchema }), updateEventController);
eventRouter.delete('/:id', authenticate, validate({ params: eventIdParamSchema }), deleteEventController);