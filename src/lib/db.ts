import { Pool } from 'pg';

// Global singleton pool for Next.js development (prevents multiple pools across hot reloads)
declare global {
  // eslint-disable-next-line no-var
  var __dbPool: Pool | undefined;
}

const connectionString =
  process.env.DATABASE_URL || 'postgresql://postgres:12345678@localhost:5432/autobot';

export const pool =
  global.__dbPool ||
  new Pool({
    connectionString,
    max: 15,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  });

if (process.env.NODE_ENV !== 'production') {
  global.__dbPool = pool;
}

/**
 * Execute a parameterized SQL query
 */
export async function query<T = any>(text: string, params: any[] = []): Promise<T[]> {
  const client = await pool.connect();
  try {
    const res = await client.query(text, params);
    return res.rows;
  } finally {
    client.release();
  }
}

/**
 * Verify database connectivity
 */
export async function testConnection(): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await query('SELECT 1 as connected');
    return { ok: Boolean(res && res.length > 0) };
  } catch (err: unknown) {
    return { ok: false, error: err instanceof Error ? err.message : 'Database connection error' };
  }
}
