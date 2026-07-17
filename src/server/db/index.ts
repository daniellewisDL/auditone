import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not set");
}

declare global {
  // eslint-disable-next-line no-var
  var __auditone_sql: ReturnType<typeof postgres> | undefined;
}

// Reuse the connection pool across Next.js dev hot reloads.
const sql = globalThis.__auditone_sql ?? postgres(connectionString, { max: 10 });
if (process.env.NODE_ENV !== "production") globalThis.__auditone_sql = sql;

export const db = drizzle(sql, { schema });
export type Db = typeof db;
export { schema };
