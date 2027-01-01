import { Pool } from "pg";
const g = globalThis as typeof globalThis & { masterPool?: Pool };
export const db = g.masterPool ?? new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 30000,
  // In Production, encrypt the connection and validate the database certificate.
  ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: true } : undefined,
});
if (process.env.NODE_ENV !== "production") g.masterPool = db;
