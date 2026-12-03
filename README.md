# EventHive API

A scalable, modular backend platform for managing community events, ticket reservations with seat-count inventory, and role-based event organization.

## 🚀 Live Deployment

**TODO: Add deployment URL after deploying to Vercel/Render**

## 📋 Features

- **User Authentication**: JWT-based signup/login with role-based access (attendee/organizer)
- **Event Management**: Create, read, update, delete events with seat inventory
- **Booking System**: Book tickets with automatic seat validation and price calculation
- **Role-Based Access Control**: Organizers can manage their events; attendees can book tickets
- **Database Integrity**: PostgreSQL with constraints, foreign keys, and cascading deletes

## 🛠️ Tech Stack

- **Runtime**: Node.js 22.x LTS
- **Language**: TypeScript (strict mode)
- **Framework**: Express 5.x
- **Database**: PostgreSQL (native `pg` driver, no ORM)
- **Auth**: bcrypt + jsonwebtoken
- **Validation**: Zod
- **Build**: tsup
- **Dev**: tsx

## 📦 Setup

### Prerequisites

- Node.js 22.x+
- PostgreSQL database (Neon, Supabase, or local)

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/eventhive-api.git
cd eventhive-api

# Install dependencies
npm install

# Copy environment template and fill in values
cp .env.example .env
# Edit .env with your DATABASE_URL, JWT_SECRET, JWT_EXPIRES_IN, PORT

# Initialize database
npm run db:init

# Development server
npm run dev

# Production build
npm run build
npm start
```

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | PostgreSQL connection string (include `?sslmode=require` for Neon/Supabase) | Yes |
| `JWT_SECRET` | Secret key for JWT signing | Yes |
| `JWT_EXPIRES_IN` | Token expiry (e.g., `7d`) | Yes |
| `PORT` | Server port (default: 5000) | No |

See `.env.example` for format.

## 🗄️ Database Schema

```sql
-- Users table
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'attendee' CHECK (role IN ('attendee', 'organizer')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Events table
CREATE TABLE events (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(100) NOT NULL,
  date TIMESTAMPTZ NOT NULL,
  location VARCHAR(255) NOT NULL,
  total_seats INTEGER NOT NULL CHECK (total_seats > 0),
  available_seats INTEGER NOT NULL,
  price NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  organizer_id INTEGER NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT seats_range CHECK (available_seats >= 0 AND available_seats <= total_seats)
);

-- Bookings table
CREATE TABLE bookings (
  id SERIAL PRIMARY KEY,
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  attendee_id INTEGER NOT NULL REFERENCES users(id),
  tickets_booked INTEGER NOT NULL CHECK (tickets_booked > 0),
  total_price NUMERIC(10,2) NOT NULL CHECK (total_price >= 0),
  status VARCHAR(20) NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

## 📚 API Documentation

### Base URL
```
http://localhost:5000/api/v1
```

### Response Format

**Success:**
```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

**Error:**
```json
{
  "success": false,
  "message": "Error description",
  "errors": [{ "field": "field_name", "message": "Error detail" }]
}
```

---

### Authentication

#### 1. User Registration
```
POST /auth/signup
```
**Body:**
```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"  // optional, defaults to "attendee"
}
```
**Response:** `201 Created`
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

**Errors:** `400` validation, `409` email exists

---

#### 2. User Login
```
POST /auth/login
```
**Body:**
```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```
**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```

**Errors:** `400` validation, `401` invalid credentials

---

### Events

#### 3. Create Event
```
POST /events
```
**Headers:** `Authorization: Bearer <token>` (organizer only)
**Body:**
```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```
**Response:** `201 Created`
```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

**Errors:** `400` validation, `401` auth, `403` not organizer

---

#### 4. Get All Events (with optional search)
```
GET /events
GET /events?search=TypeScript
```
**Access:** Public
**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [...]
}
```

---

#### 5. Get Single Event by ID
```
GET /events/:id
```
**Access:** Public
**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "...",
    "description": "...",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "...",
    "updated_at": "..."
  }
}
```

**Errors:** `400` invalid id, `404` not found

---

#### 6. Update Event
```
PATCH /events/:id
```
**Headers:** `Authorization: Bearer <token>` (owner only)
**Body:** (at least one field required)
```json
{
  "title": "Updated Title",
  "total_seats": 60
}
```
**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": { ... }
}
```

**Business Rule:** If `total_seats` is updated, `available_seats = new_total - sold_tickets`. Cannot reduce below sold tickets.

**Errors:** `400` validation/business rule, `401`, `403` not owner, `404`

---

#### 7. Delete Event
```
DELETE /events/:id
```
**Headers:** `Authorization: Bearer <token>` (owner only)
**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

**Business Rule:** Cannot delete if any confirmed bookings exist.

**Errors:** `400` has confirmed bookings, `401`, `403` not owner, `404`

---

### Bookings

#### 8. Book Event Tickets
```
POST /bookings
```
**Headers:** `Authorization: Bearer <token>` (attendee or organizer)
**Body:**
```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```
**Response:** `201 Created`
```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "...",
    "updated_at": "..."
  }
}
```

**Business Rules:**
1. Event must exist
2. Organizer cannot book own event
3. Event date must be in future
4. Sufficient available seats required

**Errors:** `400` validation/business rule, `401`, `403` own event, `404` event not found

---

#### 9. Get User Bookings
```
GET /bookings
```
**Headers:** `Authorization: Bearer <token>`
**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "..."
    }
  ]
}
```

---

#### 10. Cancel Booking
```
PATCH /bookings/:id/cancel
```
**Headers:** `Authorization: Bearer <token>` (booking owner)
**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "...",
    "updated_at": "..."
  }
}
```

**Business Rules:**
1. Must own the booking
2. Cannot cancel already cancelled booking
3. Cannot cancel after event date passed
4. Seats are restored to event

**Errors:** `400` invalid id/past event, `401`, `403` not owner, `404`, `409` already cancelled

---

## 🧪 Testing

Run smoke tests (requires running server):
```bash
npm run test:smoke
```

Tests cover:
- Signup (attendee/organizer), duplicate email, validation
- Login success/failure
- Create event (organizer/attendee/no token)
- List, search, get by ID
- Update (owner/non-owner, seat adjustment)
- Delete (with/without confirmed bookings)
- Book tickets (success, own event, overbook, past event)
- Cancel (success, double cancel, other user)

---

## 📁 Project Structure

```
src/
├── app.ts                 # Express app setup
├── server.ts              # Entry point (Vercel compatible)
├── config/
│   ├── env.ts            # Environment validation
│   ├── db.ts             # PostgreSQL pool + transaction helper
│   ├── schema.sql        # Database schema
│   └── init-db.ts        # Database initialization script
├── middleware/
│   ├── auth.middleware.ts    # JWT auth + role authorization
│   ├── error.middleware.ts   # Centralized error handling
│   └── validate.middleware.ts # Zod validation middleware
├── utils/
│   └── AppError.ts       # Custom error class
├── types/
│   └── express.d.ts      # Express Request extension
└── modules/
    ├── auth/
    │   ├── auth.route.ts
    │   ├── auth.controller.ts
    │   ├── auth.service.ts
    │   └── auth.validation.ts
    ├── event/
    │   ├── event.route.ts
    │   ├── event.controller.ts
    │   ├── event.service.ts
    │   └── event.validation.ts
    └── booking/
        ├── booking.route.ts
        ├── booking.controller.ts
        ├── booking.service.ts
        └── booking.validation.ts
```

## 🎥 Interview Video

**TODO: Add Google Drive/YouTube link after recording**

Answered questions:
1. JWT Authentication Flow
2. Role-Based Authorization
3. SQL Injection & Parameterized Queries
4. Database Connection Pooling
5. Centralized Error Handling

---

## 📄 License

MIT