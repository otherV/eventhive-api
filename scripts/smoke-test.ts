#!/usr/bin/env node
// Smoke test script for EventHive API
// Run with: npx tsx scripts/smoke-test.ts

import { pool, closePool } from '../src/config/db.js';
import dotenv from 'dotenv';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

dotenv.config();

const BASE_URL = 'http://localhost:5000';
const JWT_SECRET = process.env.JWT_SECRET!;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

interface TestResult {
  name: string;
  passed: boolean;
  details?: string;
}

const results: TestResult[] = [];
let attendeeToken: string = '';
let organizerToken: string = '';
let attendeeId: number = 0;
let organizerId: number = 0;
let eventId: number = 0;
let bookingId: number = 0;

async function request(method: string, path: string, body?: any, token?: string) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

function assert(name: string, condition: boolean, details?: string) {
  results.push({ name, passed: condition, details });
  const icon = condition ? '✅' : '❌';
  console.log(`${icon} ${name}${details ? ` - ${details}` : ''}`);
}

async function runTests() {
  console.log('🧪 Starting smoke tests...\n');
  
  // Test 1: Signup attendee
  const attendeeEmail = `test+${Date.now()}@eventhive.test`;
  const signupRes = await request('POST', '/api/v1/auth/signup', {
    name: 'Test Attendee',
    email: attendeeEmail,
    password: 'password123',
    role: 'attendee',
  });
  assert('Signup attendee', signupRes.status === 201, `Status: ${signupRes.status}`);
  if (signupRes.status === 201) attendeeId = signupRes.data.data.id;
  
  // Test 2: Signup organizer
  const organizerEmail = `test+${Date.now()}@eventhive.test`;
  const orgSignupRes = await request('POST', '/api/v1/auth/signup', {
    name: 'Test Organizer',
    email: organizerEmail,
    password: 'password123',
    role: 'organizer',
  });
  assert('Signup organizer', orgSignupRes.status === 201, `Status: ${orgSignupRes.status}`);
  if (orgSignupRes.status === 201) organizerId = orgSignupRes.data.data.id;
  
  // Test 3: Duplicate email (should fail)
  const dupRes = await request('POST', '/api/v1/auth/signup', {
    name: 'Duplicate',
    email: attendeeEmail,
    password: 'password123',
  });
  assert('Duplicate email rejected', dupRes.status === 409, `Status: ${dupRes.status}`);
  
  // Test 4: Validation failure (should fail)
  const valRes = await request('POST', '/api/v1/auth/signup', {
    name: '',
    email: 'invalid',
    password: '123',
  });
  assert('Validation failure rejected', valRes.status === 400, `Status: ${valRes.status}`);
  
  // Test 5: Login attendee
  const loginRes = await request('POST', '/api/v1/auth/login', {
    email: attendeeEmail,
    password: 'password123',
  });
  assert('Login attendee', loginRes.status === 200, `Status: ${loginRes.status}`);
  if (loginRes.status === 200) {
    attendeeToken = loginRes.data.data.token;
  }
  
  // Test 6: Login organizer
  const orgLoginRes = await request('POST', '/api/v1/auth/login', {
    email: organizerEmail,
    password: 'password123',
  });
  assert('Login organizer', orgLoginRes.status === 200, `Status: ${orgLoginRes.status}`);
  if (orgLoginRes.status === 200) {
    organizerToken = orgLoginRes.data.data.token;
  }
  
  // Test 7: Wrong password (should fail)
  const wrongPassRes = await request('POST', '/api/v1/auth/login', {
    email: attendeeEmail,
    password: 'wrongpassword',
  });
  assert('Wrong password rejected', wrongPassRes.status === 401, `Status: ${wrongPassRes.status}`);
  
  // Test 8: Create event as organizer
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const eventRes = await request('POST', '/api/v1/events', {
    title: 'Test Event',
    description: 'A test event',
    category: 'tech',
    date: tomorrow.toISOString(),
    location: 'Test Location',
    total_seats: 50,
    price: 1500.00,
  }, organizerToken);
  assert('Create event as organizer', eventRes.status === 201, `Status: ${eventRes.status}`);
  if (eventRes.status === 201) {
    eventId = eventRes.data.data.id;
    assert('Event available_seats initialized', eventRes.data.data.available_seats === 50);
  }
  
  // Test 9: Create event as attendee (should fail)
  const createAsAttendee = await request('POST', '/api/v1/events', {
    title: 'Another Event',
    description: 'Should fail',
    category: 'music',
    date: tomorrow.toISOString(),
    location: 'Loc',
    total_seats: 10,
    price: 100,
  }, attendeeToken);
  assert('Create event as attendee rejected', createAsAttendee.status === 403, `Status: ${createAsAttendee.status}`);
  
  // Test 10: Create event without token (should fail)
  const createNoToken = await request('POST', '/api/v1/events', {
    title: 'No Token',
    description: 'Should fail',
    category: 'music',
    date: tomorrow.toISOString(),
    location: 'Loc',
    total_seats: 10,
    price: 100,
  });
  assert('Create event without token rejected', createNoToken.status === 401, `Status: ${createNoToken.status}`);
  
  // Test 11: List events
  const listRes = await request('GET', '/api/v1/events');
  assert('List events', listRes.status === 200, `Status: ${listRes.status}`);
  assert('List returns array', Array.isArray(listRes.data.data));
  
  // Test 12: Search events
  const searchRes = await request('GET', '/api/v1/events?search=Test');
  assert('Search events', searchRes.status === 200, `Status: ${searchRes.status}`);
  
  // Test 13: Get single event
  const getEventRes = await request('GET', `/api/v1/events/${eventId}`);
  assert('Get single event', getEventRes.status === 200, `Status: ${getEventRes.status}`);
  assert('Event has organizer nested', getEventRes.data.data.organizer !== undefined);
  
  // Test 14: Get non-existent event (should fail)
  const get404 = await request('GET', '/api/v1/events/999999');
  assert('Get non-existent event returns 404', get404.status === 404, `Status: ${get404.status}`);
  
  // Test 15: Get invalid event id (should fail)
  const get400 = await request('GET', '/api/v1/events/abc');
  assert('Get invalid id returns 400', get400.status === 400, `Status: ${get400.status}`);
  
  // Test 16: Update event by owner
  const updateRes = await request('PATCH', `/api/v1/events/${eventId}`, {
    title: 'Updated Title',
    total_seats: 60,
  }, organizerToken);
  assert('Update event by owner', updateRes.status === 200, `Status: ${updateRes.status}`);
  assert('Available seats adjusted', updateRes.data.data.available_seats === 60);
  
  // Test 17: Update event by non-owner (should fail)
  const updateNonOwner = await request('PATCH', `/api/v1/events/${eventId}`, {
    title: 'Hack',
  }, attendeeToken);
  assert('Update by non-owner rejected', updateNonOwner.status === 403, `Status: ${updateNonOwner.status}`);
  
  // Test 18: Book tickets
  const bookRes = await request('POST', '/api/v1/bookings', {
    event_id: eventId,
    tickets_booked: 2,
  }, attendeeToken);
  assert('Book tickets', bookRes.status === 201, `Status: ${bookRes.status}`);
  if (bookRes.status === 201) {
    bookingId = bookRes.data.data.id;
    assert('Total price calculated', bookRes.data.data.total_price === '3000.00');
  }
  
  // Test 19: Organizer booking own event (should fail)
  const ownBook = await request('POST', '/api/v1/bookings', {
    event_id: eventId,
    tickets_booked: 1,
  }, organizerToken);
  assert('Organizer booking own event rejected', ownBook.status === 403, `Status: ${ownBook.status}`);
  
  // Test 20: Book too many tickets (should fail)
  const overBook = await request('POST', '/api/v1/bookings', {
    event_id: eventId,
    tickets_booked: 100,
  }, attendeeToken);
  assert('Overbooking rejected', overBook.status === 400, `Status: ${overBook.status}`);
  
  // Test 21: List user bookings
  const myBookings = await request('GET', '/api/v1/bookings', undefined, attendeeToken);
  assert('List user bookings', myBookings.status === 200, `Status: ${myBookings.status}`);
  assert('Bookings have nested event', myBookings.data.data[0]?.event !== undefined);
  
  // Test 22: Cancel booking
  const cancelRes = await request('PATCH', `/api/v1/bookings/${bookingId}/cancel`, undefined, attendeeToken);
  assert('Cancel booking', cancelRes.status === 200, `Status: ${cancelRes.status}`);
  assert('Booking status cancelled', cancelRes.data.data.status === 'cancelled');
  
  // Test 23: Cancel already cancelled (should fail)
  const doubleCancel = await request('PATCH', `/api/v1/bookings/${bookingId}/cancel`, undefined, attendeeToken);
  assert('Double cancel rejected', doubleCancel.status === 409, `Status: ${doubleCancel.status}`);
  
  // Test 24: Delete event with confirmed booking (should fail)
  // First create another booking
  const book2 = await request('POST', '/api/v1/bookings', {
    event_id: eventId,
    tickets_booked: 1,
  }, attendeeToken);
  const delWithBooking = await request('DELETE', `/api/v1/events/${eventId}`, undefined, organizerToken);
  assert('Delete with confirmed booking rejected', delWithBooking.status === 400, `Status: ${delWithBooking.status}`);
  
  // Test 25: Cancel the booking, then delete event
  const cancel2 = await request('PATCH', `/api/v1/bookings/${book2.data.data.id}/cancel`, undefined, attendeeToken);
  const delEvent = await request('DELETE', `/api/v1/events/${eventId}`, undefined, organizerToken);
  assert('Delete after cancelling all bookings', delEvent.status === 200, `Status: ${delEvent.status}`);
  assert('Delete returns data null', delEvent.data.data === null);
  
  // Summary
  console.log('\n📊 Test Summary:');
  const passed = results.filter(r => r.passed).length;
  const failed = results.filter(r => !r.passed).length;
  console.log(`✅ Passed: ${passed}`);
  console.log(`❌ Failed: ${failed}`);
  
  if (failed > 0) {
    console.log('\nFailed tests:');
    results.filter(r => !r.passed).forEach(r => console.log(`  - ${r.name}${r.details ? ` (${r.details})` : ''}`));
    process.exit(1);
  }
  
  await closePool();
}

runTests().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});