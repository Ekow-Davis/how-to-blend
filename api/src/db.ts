import pg from "pg";
import { env } from "./env.js";

/**
 * One pool for the process. Railway's Postgres requires TLS but presents a
 * certificate the default verifier rejects, so verification is relaxed for
 * managed URLs only — a local dev database over plain TCP is left alone.
 */
const needsSsl = /\brailway\b|\bsslmode=require\b/.test(env.DATABASE_URL);

export const pool = new pg.Pool({
  connectionString: env.DATABASE_URL,
  ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
  max: 6,
  idleTimeoutMillis: 30_000
});

export async function query<T extends pg.QueryResultRow = pg.QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<T[]> {
  const res = await pool.query<T>(text, params);
  return res.rows;
}

export interface SubscriberRow {
  id: string;
  email: string;
  display_name: string | null;
  timezone: string;
  send_at: string;
  cadence: "daily" | "weekdays" | "weekly";
  confirmed_at: Date | null;
  unsubscribed_at: Date | null;
  last_sent_day: string | null;
  last_practice_day: string | null;
  last_known_streak: number;
}
