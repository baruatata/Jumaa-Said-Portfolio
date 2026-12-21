import { Pool } from "pg";
const g = globalThis as typeof globalThis & { masterPool?: Pool };
export const db = g.masterPool ?? new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false }, max: 5 });
if (process.env.NODE_ENV !== "production") g.masterPool = db;
