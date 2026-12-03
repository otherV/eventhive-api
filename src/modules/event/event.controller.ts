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
    const data = req.body;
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
    const search = req.query.search as string | undefined;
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
    const { id } = req.params;
    const event = await findEventWithOrganizer(parseInt(id, 10));
    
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
    const { id } = req.params;
    const data = req.body;
    const organizerId = req.user!.id;
    
    const event = await updateEvent(parseInt(id, 10), organizerId, data);
    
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
    const { id } = req.params;
    const organizerId = req.user!.id;
    
    await deleteEvent(parseInt(id, 10), organizerId);
    
    return res.status(200).json({
      success: true,
      message: 'Event deleted successfully',
      data: null,
    });
  } catch (err) {
    next(err);
  }
}