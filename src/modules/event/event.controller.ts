import { Request, Response, NextFunction } from 'express';
import { 
  createEvent, 
  listEvents, 
  findEventWithOrganizer, 
  updateEvent, 
  deleteEvent 
} from './event.service.js';
import { AppError } from '../../utils/AppError.js';

export async function createEventController(req: Request, res: Response, next: NextFunction) {
  try {
    const data = res.locals.validated.body;
    const organizerId = req.user!.id;
    
    const event = await createEvent(organizerId, data);
    
    return res.status(201).json({
      success: true,
      message: 'Event created successfully',
      data: event,
    });
  } catch (err) {
    next(err);
  }
}

export async function listEventsController(req: Request, res: Response, next: NextFunction) {
  try {
    const search = res.locals.validated.query?.search;
    const events = await listEvents(search);
    
    return res.status(200).json({
      success: true,
      message: 'Events retrieved successfully',
      data: events,
    });
  } catch (err) {
    next(err);
  }
}

export async function getEventController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = res.locals.validated.params;
    const event = await findEventWithOrganizer(id);
    
    if (!event) {
      throw AppError.notFound('Event not found');
    }
    
    return res.status(200).json({
      success: true,
      message: 'Event retrieved successfully',
      data: event,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateEventController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = res.locals.validated.params;
    const data = res.locals.validated.body;
    const organizerId = req.user!.id;
    
    const event = await updateEvent(id, organizerId, data);
    
    return res.status(200).json({
      success: true,
      message: 'Event updated successfully',
      data: event,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteEventController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = res.locals.validated.params;
    const organizerId = req.user!.id;
    
    await deleteEvent(id, organizerId);
    
    return res.status(200).json({
      success: true,
      message: 'Event deleted successfully',
      data: null,
    });
  } catch (err) {
    next(err);
  }
}