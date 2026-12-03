import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { queryOne } from '../../config/db.js';
import { AppError } from '../../utils/AppError.js';

const SALT_ROUNDS = 10;

export interface UserRow {
  id: number;
  name: string;
  email: string;
  password: string;
  role: 'attendee' | 'organizer';
  created_at: Date;
  updated_at: Date;
}

export async function findUserByEmail(email: string): Promise<UserRow | null> {
  return queryOne<UserRow>(
    'SELECT id, name, email, password, role, created_at, updated_at FROM users WHERE LOWER(email) = LOWER($1)',
    [email]
  );
}

export async function createUser(
  name: string,
  email: string,
  password: string,
  role: 'attendee' | 'organizer'
): Promise<Omit<UserRow, 'password'>> {
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  
  const result = await queryOne<Omit<UserRow, 'password'>>(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, LOWER($2), $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [name, email, passwordHash, role]
  );
  
  if (!result) {
    throw AppError.internal('Failed to create user');
  }
  
  return result;
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateToken(user: { id: number; role: string }): string {
  return jwt.sign({ id: user.id, role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export function verifyToken(token: string): { id: number; role: string } {
  try {
    return jwt.verify(token, env.JWT_SECRET) as { id: number; role: string };
  } catch {
    throw AppError.unauthorized('Invalid or expired token');
  }
}