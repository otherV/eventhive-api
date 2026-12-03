import { pool, withTransaction, query, queryOne, txQuery, txQueryOne } from '../../config/db.js';
import { AppError } from '../../utils/AppError.js';

export interface BookingRow {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string;
  status: 'confirmed' | 'cancelled';
  created_at: Date;
  updated_at: Date;
}

export interface BookingWithEventRow extends BookingRow {
  event_id: number;
  event_title: string;
  event_date: Date;
  event_location: string;
}

export async function findBookingById(id: number): Promise<BookingRow | null> {
  return queryOne<BookingRow>(
    `SELECT id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at
     FROM bookings WHERE id = $1`,
    [id]
  );
}

export async function findBookingWithEvent(id: number): Promise<BookingWithEventRow | null> {
  const result = await query<BookingWithEventRow>(
    `SELECT b.id, b.event_id, b.attendee_id, b.tickets_booked, b.total_price, b.status, b.created_at, b.updated_at,
            e.title as event_title, e.date as event_date, e.location as event_location
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.id = $1`,
    [id]
  );
  
  return result[0] || null;
}

export async function listUserBookings(attendeeId: number): Promise<BookingWithEventRow[]> {
  return query<BookingWithEventRow>(
    `SELECT b.id, b.event_id, b.attendee_id, b.tickets_booked, b.total_price, b.status, b.created_at, b.updated_at,
            e.title as event_title, e.date as event_date, e.location as event_location
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC`,
    [attendeeId]
  );
}

export async function createBooking(
  attendeeId: number,
  eventId: number,
  ticketsBooked: number
): Promise<BookingRow> {
  return withTransaction(async (client) => {
    // Lock and read the event
    const eventResult = await txQuery<{ 
      id: number; 
      organizer_id: number; 
      date: Date; 
      available_seats: number; 
      price: string 
    }>(
      client,
      `SELECT id, organizer_id, date, available_seats, price FROM events WHERE id = $1 FOR UPDATE`,
      [eventId]
    );
    const event = eventResult[0];
    
    if (!event) {
      throw AppError.notFound('Event not found');
    }
    
    if (event.organizer_id === attendeeId) {
      throw AppError.forbidden('Organizers cannot book their own events');
    }
    
    if (new Date(event.date) < new Date()) {
      throw AppError.badRequest('Cannot book tickets for a past event');
    }
    
    if (event.available_seats < ticketsBooked) {
      throw AppError.badRequest('Insufficient available seats for this event');
    }
    
    // Calculate total_price in JavaScript to avoid parameter type conflict
    const totalPrice = (parseFloat(event.price) * ticketsBooked).toFixed(2);
    
    const bookingResult = await txQuery<BookingRow>(
      client,
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
       VALUES ($1, $2, $3, $4)
       RETURNING id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at`,
      [eventId, attendeeId, ticketsBooked, totalPrice]
    );
    const result = bookingResult[0];
    
    if (!result) {
      throw AppError.internal('Failed to create booking');
    }
    
    // Decrement available seats
    await client.query(
      `UPDATE events SET available_seats = available_seats - $2, updated_at = NOW() WHERE id = $1`,
      [eventId, ticketsBooked]
    );
    
    return result;
  });
}

export async function cancelBooking(
  bookingId: number,
  attendeeId: number
): Promise<BookingRow> {
  return withTransaction(async (client) => {
    // Lock booking and event
    const bookingResult = await txQuery<BookingWithEventRow>(
      client,
      `SELECT b.*, e.date as event_date
       FROM bookings b
       JOIN events e ON e.id = b.event_id
       WHERE b.id = $1 FOR UPDATE OF b, e`,
      [bookingId]
    );
    const booking = bookingResult[0];
    
    if (!booking) {
      throw AppError.notFound('Booking not found');
    }
    
    if (booking.attendee_id !== attendeeId) {
      throw AppError.forbidden('Booking belongs to another user');
    }
    
    if (booking.status === 'cancelled') {
      throw AppError.conflict('Booking already cancelled');
    }
    
    if (new Date(booking.event_date) < new Date()) {
      throw AppError.badRequest('Cannot cancel booking for a past event');
    }
    
    // Update booking status
    const updateResult = await txQuery<BookingRow>(
      client,
      `UPDATE bookings SET status = 'cancelled', updated_at = NOW() WHERE id = $1 RETURNING *`,
      [bookingId]
    );
    const result = updateResult[0];
    
    if (!result) {
      throw AppError.internal('Failed to cancel booking');
    }
    
    // Increment available seats
    await client.query(
      `UPDATE events SET available_seats = available_seats + $2, updated_at = NOW() WHERE id = $1`,
      [booking.event_id, booking.tickets_booked]
    );
    
    return result;
  });
}