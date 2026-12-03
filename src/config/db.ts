import { Pool, PoolClient, QueryResult } from 'pg';
import { env } from './env.js';

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  max: 5,
});

export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function query<T = any>(text: string, params?: any[]): Promise<T[]> {
  const result = await pool.query(text, params);
  return result.rows;
}

export async function queryOne<T = any>(text: string, params?: any[]): Promise<T | null> {
  const result = await pool.query(text, params);
  return result.rows[0] || null;
}

// Helper to use inside transactions
export async function txQuery<T = any>(client: PoolClient, text: string, params?: any[]): Promise<T[]> {
  const result = await client.query(text, params);
  return result.rows;
}

export async function txQueryOne<T = any>(client: PoolClient, text: string, params?: any[]): Promise<T | null> {
  const result = await client.query(text, params);
  return result.rows[0] || null;
}

export async function closePool() {
  await pool.end();
}