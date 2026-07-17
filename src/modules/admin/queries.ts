import "server-only";
import { count } from "drizzle-orm";
import { db } from "@/server/db";
import { users } from "@/server/db/schema";

/** First-run detection for the /setup flow. */
export async function hasAnyUsers(): Promise<boolean> {
  const [row] = await db.select({ n: count() }).from(users);
  return (row?.n ?? 0) > 0;
}
