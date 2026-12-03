import { Request, Response, NextFunction } from 'express';
import { 
  createBooking, 
  listUserBookings, 
  cancelBooking 
} from './booking.service.js';
import { AppError } from '../../utils/AppError.js';

export async function createBookingController(req: Request, res: Response, next: NextFunction) {
  try {
    const data = res.locals.validated.body;
    const attendeeId = req.user!.id;
    
    const booking = await createBooking(attendeeId, data.event_id, data.tickets_booked);
    
    return res.status(201).json({
      success: true,
      message: 'Tickets booked successfully',
      data: booking,
    });
  } catch (err) {
    next(err);
  }
}

export async function listBookingsController(req: Request, res: Response, next: NextFunction) {
  try {
    const attendeeId = req.user!.id;
    const bookings = await listUserBookings(attendeeId);
    
    // Transform to match spec response format
    const formattedBookings = bookings.map(b => ({
      id: b.id,
      event: {
        id: b.event_id,
        title: b.event_title,
        date: b.event_date,
        location: b.event_location,
      },
      tickets_booked: b.tickets_booked,
      total_price: b.total_price,
      status: b.status,
      created_at: b.created_at,
    }));
    
    return res.status(200).json({
      success: true,
      message: 'Bookings retrieved successfully',
      data: formattedBookings,
    });
  } catch (err) {
    next(err);
  }
}

export async function cancelBookingController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = res.locals.validated.params;
    const attendeeId = req.user!.id;
    
    const booking = await cancelBooking(id, attendeeId);
    
    return res.status(200).json({
      success: true,
      message: 'Booking cancelled successfully',
      data: booking,
    });
  } catch (err) {
    next(err);
  }
}