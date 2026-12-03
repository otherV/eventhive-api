import { pool, withTransaction, query, queryOne, txQuery, txQueryOne } from '../../config/db.js';
import { AppError } from '../../utils/AppError.js';

export interface EventRow {
  id: number;
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string;
  organizer_id: number;
  created_at: Date;
  updated_at: Date;
}

export interface OrganizerRow {
  id: number;
  name: string;
  email: string;
}

export interface EventWithOrganizerRow extends EventRow {
  organizer_name: string;
  organizer_email: string;
}

export async function findEventById(id: number): Promise<EventRow | null> {
  return queryOne<EventRow>(
    `SELECT id, title, description, category, date, location, total_seats, available_seats, price, organizer_id, created_at, updated_at
     FROM events WHERE id = $1`,
    [id]
  );
}

export async function findEventWithOrganizer(id: number): Promise<(EventRow & { organizer: OrganizerRow }) | null> {
  const result = await query<EventWithOrganizerRow>(
    `SELECT e.id, e.title, e.description, e.category, e.date, e.location, e.total_seats, e.available_seats, e.price, e.organizer_id, e.created_at, e.updated_at,
            u.name as organizer_name, u.email as organizer_email
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [id]
  );
  
  if (result.length === 0) return null;
  
  const row = result[0];
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: row.date,
    location: row.location,
    total_seats: row.total_seats,
    available_seats: row.available_seats,
    price: row.price,
    organizer_id: row.organizer_id,
    created_at: row.created_at,
    updated_at: row.updated_at,
    organizer: {
      id: row.organizer_id,
      name: row.organizer_name,
      email: row.organizer_email,
    },
  };
}

export async function listEvents(search?: string): Promise<EventRow[]> {
  if (search) {
    const term = `%${search.trim().replace(/[%_]/g, '\\$&')}%`;
    return query<EventRow>(
      `SELECT id, title, description, category, date, location, total_seats, available_seats, price, organizer_id, created_at, updated_at
       FROM events
       WHERE title ILIKE $1 ESCAPE '\\' OR description ILIKE $1 ESCAPE '\\'
       ORDER BY created_at DESC`,
      [term]
    );
  }
  
  return query<EventRow>(
    `SELECT id, title, description, category, date, location, total_seats, available_seats, price, organizer_id, created_at, updated_at
     FROM events
     ORDER BY created_at DESC`
  );
}

export async function createEvent(
  organizerId: number,
  data: {
    title: string;
    description: string;
    category: string;
    date: string;
    location: string;
    total_seats: number;
    price: number;
  }
): Promise<EventRow> {
  const result = await queryOne<EventRow>(
    `INSERT INTO events (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING id, title, description, category, date, location, total_seats, available_seats, price, organizer_id, created_at, updated_at`,
    [data.title, data.description, data.category, data.date, data.location, data.total_seats, data.price, organizerId]
  );
  
  if (!result) {
    throw AppError.internal('Failed to create event');
  }
  
  return result;
}

export async function updateEvent(
  eventId: number,
  organizerId: number,
  data: {
    title?: string;
    description?: string;
    category?: string;
    date?: string;
    location?: string;
    total_seats?: number;
    price?: number;
  }
): Promise<EventRow> {
  return withTransaction(async (client) => {
    // Lock the event row
    const event = await txQueryOne<EventRow>(
      client,
      `SELECT id, title, description, category, date, location, total_seats, available_seats, price, organizer_id, created_at, updated_at
       FROM events WHERE id = $1 FOR UPDATE`,
      [eventId]
    );
    
    if (!event) {
      throw AppError.notFound('Event not found');
    }
    
    if (event.organizer_id !== organizerId) {
      throw AppError.forbidden('Not the event owner');
    }
    
    // Count confirmed tickets sold
    const soldResult = await txQueryOne<{ sold: number }>(
      client,
      `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
       FROM bookings
       WHERE event_id = $1 AND status = 'confirmed'`,
      [eventId]
    );
    const sold = soldResult?.sold || 0;
    
    const ALLOWED = ['title', 'description', 'category', 'date', 'location', 'total_seats', 'price'] as const;
    const sets: string[] = [];
    const values: unknown[] = [];
    
    for (const key of ALLOWED) {
      const value = data[key as keyof typeof data];
      if (value !== undefined) {
        values.push(value);
        sets.push(`${key} = $${values.length}`);
      }
    }
    
    // Handle available_seats recalculation if total_seats changed
    let newAvailableSeats = event.available_seats;
    if (data.total_seats !== undefined) {
      newAvailableSeats = data.total_seats - sold;
      if (newAvailableSeats < 0) {
        throw AppError.badRequest('Total seats cannot be less than tickets already sold');
      }
      values.push(newAvailableSeats);
      sets.push(`available_seats = $${values.length}`);
    }
    
    values.push(eventId);
    sets.push('updated_at = NOW()');
    
    const sql = `UPDATE events SET ${sets.join(', ')} WHERE id = $${values.length} RETURNING *`;
    
    const result = await txQueryOne<EventRow>(client, sql, values);
    if (!result) {
      throw AppError.internal('Failed to update event');
    }
    
    return result;
  });
}

export async function deleteEvent(eventId: number, organizerId: number): Promise<void> {
  return withTransaction(async (client) => {
    // Check ownership
    const event = await txQueryOne<{ id: number; organizer_id: number }>(
      client,
      `SELECT id, organizer_id FROM events WHERE id = $1`,
      [eventId]
    );
    
    if (!event) {
      throw AppError.notFound('Event not found');
    }
    
    if (event.organizer_id !== organizerId) {
      throw AppError.forbidden('Not the event owner');
    }
    
    // Check for confirmed bookings
    const confirmedBooking = await txQueryOne<{ id: number }>(
      client,
      `SELECT 1 FROM bookings WHERE event_id = $1 AND status = 'confirmed' LIMIT 1`,
      [eventId]
    );
    
    if (confirmedBooking) {
      throw AppError.badRequest('Cannot delete event with confirmed bookings');
    }
    
    await client.query('DELETE FROM events WHERE id = $1', [eventId]);
  });
}

export async function findEventsByOrganizer(organizerId: number): Promise<EventRow[]> {
  return query<EventRow>(
    `SELECT id, title, description, category, date, location, total_seats, available_seats, price, organizer_id, created_at, updated_at
     FROM events WHERE organizer_id = $1 ORDER BY created_at DESC`,
    [organizerId]
  );
}